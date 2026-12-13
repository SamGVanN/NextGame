/*
 * Durations
 * The durations and the time played are stored in minutes (domain-model.md) and shown in decimal
 * hours, as HowLongToBeat gives them: 750 minutes is 12.5 h.
 */

import type { Dictionary } from '../i18n/Dictionary';

const MINUTES_PER_HOUR = 60;

/** Hours keep two decimals: converting back gives the same minutes (error below 0.5 minute) */
const HOURS_PRECISION = 100;

/**
 * Minutes to decimal hours, rounded to two decimals
 * @param minutes A stored duration, or null if unknown
 */
function minutesToHours(minutes: number | null): number | null {
  if (minutes === null) return null;
  return Math.round((minutes / MINUTES_PER_HOUR) * HOURS_PRECISION) / HOURS_PRECISION;
}

/**
 * Decimal hours typed by the user to whole minutes. The domain checks the result (no negative
 * duration): this function only converts.
 * @param hours Hours, or null if the field is empty
 */
function hoursToMinutes(hours: number | null): number | null {
  if (hours === null) return null;
  // + 0 turns the -0 of a tiny negative input into 0
  return Math.round(hours * MINUTES_PER_HOUR) + 0;
}

/**
 * A duration as shown in a card or a table
 * @param minutes A stored duration, or null if unknown
 * @param t The dictionary of the interface
 */
function formatDuration(minutes: number | null, t: Dictionary): string {
  const hours = minutesToHours(minutes);
  return hours === null ? t.common.notSet : t.format.hours(String(hours));
}

export { formatDuration, hoursToMinutes, minutesToHours };
