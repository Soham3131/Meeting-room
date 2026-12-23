const IST_TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET = '+05:30';
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const FIRST_SLOT_HOUR = 9;
const LAST_SLOT_HOUR = 17;
const SLOTS_PER_DAY = LAST_SLOT_HOUR - FIRST_SLOT_HOUR + 1;

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Returns the exact UTC epoch milliseconds when an IST hourly slot starts.
 * Does not depend on the host server's local timezone.
 */
function getSlotStartUtcMs(dateStr, hour) {
  const paddedHour = String(hour).padStart(2, '0');
  return Date.parse(`${dateStr}T${paddedHour}:00:00${IST_OFFSET}`);
}

/**
 * Returns true if the given IST date + hour slot has already started
 * (or is in the past) compared to the current instant.
 */
function hasSlotStartedIST(dateStr, hour, nowMs = Date.now()) {
  const slotStartMs = getSlotStartUtcMs(dateStr, hour);
  return nowMs >= slotStartMs;
}

/**
 * Returns the current date string (YYYY-MM-DD) in Asia/Kolkata timezone.
 */
function getTodayIST(nowMs = Date.now()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date(nowMs));
}

/**
 * Counts the number of calendar days between fromDate and toDate inclusive.
 */
function countDaysInclusive(fromDate, toDate) {
  const [fy, fm, fd] = fromDate.split('-').map(Number);
  const [ty, tm, td] = toDate.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((toUtc - fromUtc) / msPerDay) + 1;
}

module.exports = {
  IST_TIMEZONE,
  FIRST_SLOT_HOUR,
  LAST_SLOT_HOUR,
  SLOTS_PER_DAY,
  isValidDateString,
  getSlotStartUtcMs,
  hasSlotStartedIST,
  getTodayIST,
  countDaysInclusive,
};
