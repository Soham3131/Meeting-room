const bookingService = require('../services/bookingService');

async function listBookings(req, res, next) {
  try {
    const bookings = await bookingService.getBookingsByDate(
      req.user,
      req.query.date,
      req.query.status
    );
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
}

async function createBooking(req, res, next) {
  try {
    const booking = await bookingService.createBooking(req.user, req.body);
    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const booking = await bookingService.cancelBooking(req.user, req.params.id);
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
}

module.exports = { listBookings, createBooking, cancelBooking };
