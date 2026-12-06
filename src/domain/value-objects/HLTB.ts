/*
 * HLTB Value Object
 * Represents game durations in minutes
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing game durations in minutes
 * @typedef {number & { readonly __brand: 'HLTB' }} HLTB
 */
type HLTB = number & { readonly __brand: 'HLTB' };

/**
 * Creates a new HLTB instance
 * @param value The duration in minutes
 * @returns HLTB instance or null
 * @throws {ValidationError} If duration is negative
 */
function createHLTB(value: number | null): HLTB | null {
  if (value === null) return null;
  if (value < 0) throw new ValidationError("Duration cannot be negative");
  return value as HLTB;
}

export { createHLTB };
export type { HLTB };