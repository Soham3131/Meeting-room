const mongoose = require('mongoose');
const { FIRST_SLOT_HOUR, LAST_SLOT_HOUR } = require('../utils/istTime');

const bookingSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    organisationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organisation',
      required: true,
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 80,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    hour: {
      type: Number,
      required: true,
      min: FIRST_SLOT_HOUR,
      max: LAST_SLOT_HOUR,
      validate: {
        validator: Number.isInteger,
        message: 'Hour must be an integer',
      },
    },
    status: {
      type: String,
      enum: ['active', 'cancelled'],
      default: 'active',
      required: true,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

// CRITICAL: Prevents duplicate active bookings for the same room, date, and hour.
// Cancelled bookings are excluded so the slot can be booked again.
bookingSchema.index(
  { roomId: 1, date: 1, hour: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
    name: 'unique_active_room_date_hour',
  }
);

// Optimises organisation-scoped day queries and usage report aggregations.
bookingSchema.index(
  { organisationId: 1, date: 1, status: 1 },
  { name: 'idx_org_date_status' }
);

module.exports = mongoose.model('Booking', bookingSchema);
