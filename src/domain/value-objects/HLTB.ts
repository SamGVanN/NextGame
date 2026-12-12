/*
 * HLTB Value Object
 * Represents a game duration in whole minutes (HowLongToBeat)
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a game duration in minutes
 * @typedef {number & { readonly __brand: 'HLTB' }} HLTB
 */
type HLTB = number & { readonly __brand: 'HLTB' };

/**
 * Creates a new HLTB instance
 * @param value The duration in whole minutes (adapters must round hours * 60 before calling)
 * @returns HLTB instance or null
 * @throws {ValidationError} If duration is not a non-negative integer (NaN and Infinity included)
 */
function createHLTB(value: number | null): HLTB | null {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidationError(`Duration must be a non-negative integer number of minutes, got ${value}`);
  }
  return value as HLTB;
}

export { createHLTB };
export type { HLTB };
