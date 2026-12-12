/*
 * Format checks
 * Pure string format checks shared by the domain entities
 */

/** UUID version 4, as produced by crypto.randomUUID() (case-insensitive) */
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** ISO calendar date, without time */
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Tells whether a string is a UUID v4
 * @param value The value to check
 */
function isUuidV4(value: string): boolean {
  return UUID_V4_PATTERN.test(value);
}

/**
 * Tells whether a string is an ISO `YYYY-MM-DD` date that exists in the calendar
 * @param value The value to check
 */
function isIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // An impossible month gives an invalid Date, whose toISOString() would throw
  if (Number.isNaN(date.getTime())) return false;
  // Date rolls impossible days over (2025-02-30 becomes 2025-03-02): a real date survives the round trip
  return date.toISOString().slice(0, 10) === value;
}

export { isIsoDate, isUuidV4 };
