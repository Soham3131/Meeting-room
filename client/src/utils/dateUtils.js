export const IST_TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET = '+05:30';
export const FIRST_SLOT_HOUR = 9;
export const LAST_SLOT_HOUR = 17;
export const SLOTS_PER_DAY = LAST_SLOT_HOUR - FIRST_SLOT_HOUR + 1;

export const TIME_SLOTS = Array.from(
  { length: SLOTS_PER_DAY },
  (_, index) => FIRST_SLOT_HOUR + index
);

export function formatHourShort(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function formatSlotRange(hour) {
  return `${formatHourShort(hour)}–${formatHourShort(hour + 1)}`;
}

export function getTodayIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getCurrentISTTimeLabel() {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

export function isSlotPastIST(dateStr, hour, nowMs = Date.now()) {
  if (!dateStr) return false;
  const paddedHour = String(hour).padStart(2, '0');
  const slotStartMs = Date.parse(`${dateStr}T${paddedHour}:00:00${IST_OFFSET}`);
  return nowMs >= slotStartMs;
}

export function shiftDate(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(utc);
}

export function formatCompactDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(utc);
}

export function countDaysInclusive(fromDate, toDate) {
  if (!fromDate || !toDate || fromDate > toDate) return 0;
  const [fy, fm, fd] = fromDate.split('-').map(Number);
  const [ty, tm, td] = toDate.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.floor((toUtc - fromUtc) / 86400000) + 1;
}

export function formatISTDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return `${new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)} IST`;
}
