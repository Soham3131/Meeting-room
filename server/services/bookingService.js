const Booking = require('../models/Booking');
const Room = require('../models/Room');
const { AppError } = require('../utils/errors');
const {
  validateObjectId,
  validateDateParam,
  validateHour,
  validateTitle,
} = require('../utils/validators');
const { hasSlotStartedIST } = require('../utils/istTime');
const { enqueueBookingConfirmation } = require('./notificationService');

function serializeBooking(booking, roomNameFallback = '') {
  const room =
    booking.roomId && typeof booking.roomId === 'object' && booking.roomId.name
      ? booking.roomId
      : null;

  const booker =
    booking.bookedBy && typeof booking.bookedBy === 'object' && booking.bookedBy.email
      ? booking.bookedBy
      : null;

  const cancelledByObj =
    booking.cancelledBy &&
      typeof booking.cancelledBy === 'object' &&
      booking.cancelledBy.email
      ? booking.cancelledBy
      : null;

  return {
    id: booking._id.toString(),
    roomId: room ? room._id.toString() : booking.roomId.toString(),
    roomName: room ? room.name : roomNameFallback,
    title: booking.title,
    date: booking.date,
    hour: booking.hour,
    status: booking.status,
    createdAt: booking.createdAt,
    cancelledAt: booking.cancelledAt || null,
    cancelledBy: cancelledByObj
      ? cancelledByObj._id.toString()
      : booking.cancelledBy
        ? booking.cancelledBy.toString()
        : null,
    ...(cancelledByObj
      ? {
        cancelledByUser: {
          id: cancelledByObj._id.toString(),
          name: cancelledByObj.name,
          email: cancelledByObj.email,
        },
      }
      : {}),
    bookedBy: booker
      ? {
        id: booker._id.toString(),
        name: booker.name,
        email: booker.email,
      }
      : {
        id: booking.bookedBy.toString(),
      },
  };
}

async function getBookingsByDate(user, date, statusParam) {
  const validDate = validateDateParam(date, 'date');
  const status = statusParam === undefined ? 'active' : String(statusParam);

  if (status !== 'active' && status !== 'cancelled') {
    throw new AppError(400, 'Invalid status filter. Use "active" or "cancelled"');
  }

  const filter = {
    organisationId: user.organisationId,
    date: validDate,
    status,
  };

  // For cancelled history, members can only see their own cancelled bookings;
  // admins can see all cancelled bookings within their organisation.
  if (status === 'cancelled' && user.role !== 'admin') {
    filter.bookedBy = user.id;
  }

  const query = Booking.find(filter)
    .populate('roomId', 'name')
    .populate('bookedBy', 'name email');

  if (status === 'cancelled') {
    query.populate('cancelledBy', 'name email').sort({ cancelledAt: -1, hour: 1 });
  } else {
    query.sort({ hour: 1, createdAt: 1 });
  }

  const bookings = await query.lean();

  return bookings.map((booking) => serializeBooking(booking));
}

async function getActiveBookingsByDate(organisationId, date) {
  return getBookingsByDate({ organisationId, role: 'admin' }, date, 'active');
}

async function createBooking(user, payload) {
  const { roomId, date, hour, title } = payload || {};

  // Explicitly ignore any organisationId sent in the request body.
  const validRoomId = validateObjectId(roomId, 'roomId');
  const validDate = validateDateParam(date, 'date');
  const validHour = validateHour(hour);
  const validTitle = validateTitle(title);

  // Ensure the room exists AND belongs to the authenticated user's organisation.
  const room = await Room.findOne({
    _id: validRoomId,
    organisationId: user.organisationId,
  }).lean();

  if (!room) {
    throw new AppError(404, 'Room not found in your organisation');
  }

  // Enforce IST-aware start time validation (never relies on server local timezone).
  if (hasSlotStartedIST(validDate, validHour)) {
    throw new AppError(
      400,
      'This slot has already started and cannot be booked'
    );
  }

  let created;
  try {
    created = await Booking.create({
      roomId: room._id,
      organisationId: user.organisationId,
      bookedBy: user.id,
      title: validTitle,
      date: validDate,
      hour: validHour,
      status: 'active',
    });
  } catch (err) {
    // MongoDB unique compound partial index is the authoritative concurrency guard.
    if (err.code === 11000) {
      throw new AppError(409, 'This slot is already booked');
    }
    throw err;
  }

  const populated = await Booking.findById(created._id)
    .populate('roomId', 'name')
    .populate('bookedBy', 'name email')
    .lean();

  const serialized = serializeBooking(populated, room.name);

  enqueueBookingConfirmation({
    id: serialized.id,
    roomName: room.name,
    date: validDate,
    hour: validHour,
    title: validTitle,
    userEmail: user.email,
  });

  return serialized;
}

async function cancelBooking(user, bookingId) {
  const validBookingId = validateObjectId(bookingId, 'booking ID');

  // First check existence strictly within the caller's organisation.
  const existing = await Booking.findOne({
    _id: validBookingId,
    organisationId: user.organisationId,
  }).lean();

  if (!existing) {
    throw new AppError(404, 'Booking not found in your organisation');
  }

  const isOwner = existing.bookedBy.toString() === user.id;
  if (user.role !== 'admin' && !isOwner) {
    throw new AppError(403, 'You can only cancel your own bookings');
  }

  if (existing.status === 'cancelled') {
    throw new AppError(409, 'Booking is already cancelled');
  }

  // Atomic conditional update ensures two simultaneous cancel requests
  // cannot both succeed.
  const filter = {
    _id: validBookingId,
    organisationId: user.organisationId,
    status: 'active',
  };
  if (user.role !== 'admin') {
    filter.bookedBy = user.id;
  }

  const updated = await Booking.findOneAndUpdate(
    filter,
    {
      $set: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy: user.id,
      },
    },
    { new: true }
  )
    .populate('roomId', 'name')
    .populate('bookedBy', 'name email')
    .lean();

  if (!updated) {
    const latest = await Booking.findOne({
      _id: validBookingId,
      organisationId: user.organisationId,
    }).lean();

    if (!latest) {
      throw new AppError(404, 'Booking not found in your organisation');
    }
    if (latest.status === 'cancelled') {
      throw new AppError(409, 'Booking is already cancelled');
    }
    throw new AppError(403, 'You can only cancel your own bookings');
  }

  return serializeBooking(updated);
}

module.exports = {
  getBookingsByDate,
  getActiveBookingsByDate,
  createBooking,
  cancelBooking,
};
