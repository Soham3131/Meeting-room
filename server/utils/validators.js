const mongoose = require('mongoose');
const { AppError } = require('./errors');
const {
  isValidDateString,
  FIRST_SLOT_HOUR,
  LAST_SLOT_HOUR,
} = require('./istTime');

function validateObjectId(id, label = 'ID') {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label}`);
  }
  return id;
}

function validateDateParam(dateStr, label = 'date') {
  if (!isValidDateString(dateStr)) {
    throw new AppError(
      400,
      `Invalid ${label}. Please provide a valid date in YYYY-MM-DD format`
    );
  }
  return dateStr;
}

function validateHour(hour) {
  if (
    typeof hour !== 'number' ||
    !Number.isInteger(hour) ||
    hour < FIRST_SLOT_HOUR ||
    hour > LAST_SLOT_HOUR
  ) {
    throw new AppError(
      400,
      `Hour must be a whole number between ${FIRST_SLOT_HOUR} and ${LAST_SLOT_HOUR}`
    );
  }
  return hour;
}

function validateTitle(title) {
  if (typeof title !== 'string') {
    throw new AppError(400, 'Booking title is required');
  }
  const trimmed = title.trim();
  if (trimmed.length < 3 || trimmed.length > 80) {
    throw new AppError(400, 'Booking title must be between 3 and 80 characters');
  }
  return trimmed;
}

module.exports = {
  validateObjectId,
  validateDateParam,
  validateHour,
  validateTitle,
};
