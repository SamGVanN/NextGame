/*
 * Minutes Value Object
 * A duration in whole minutes: HLTB durations and time played
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a duration in whole minutes
 * @typedef {number & { readonly __brand: 'Minutes' }} Minutes
 */
type Minutes = number & { readonly __brand: 'Minutes' };

/**
 * Creates a new Minutes instance
 * @param value The duration in whole minutes (adapters round `hours * 60` before calling)
 * @returns Minutes instance or null
 * @throws {ValidationError} If the value is not a non-negative integer (NaN and Infinity included)
 */
function createMinutes(value: number | null): Minutes | null {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidationError(`Duration must be a non-negative integer number of minutes, got ${value}`);
  }
  return value as Minutes;
}

export { createMinutes };
export type { Minutes };
