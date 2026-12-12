/*
 * Metascore Value Object
 * Represents a Metacritic score (integer 0-100 or null)
 */

import { MAX_METASCORE, MIN_METASCORE } from '../constants';
import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a Metacritic score
 * @typedef {number & { readonly __brand: 'Metascore' }} Metascore
 */
type Metascore = number & { readonly __brand: 'Metascore' };

/**
 * Creates a new Metascore instance
 * @param value The Metacritic score (integer 0-100 or null)
 * @returns Metascore instance or null
 * @throws {ValidationError} If value is not an integer within 0-100 (NaN included)
 */
function createMetascore(value: number | null): Metascore | null {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < MIN_METASCORE || value > MAX_METASCORE) {
    throw new ValidationError(
      `Metascore must be an integer between ${MIN_METASCORE} and ${MAX_METASCORE}, got ${value}`
    );
  }
  return value as Metascore;
}

export { createMetascore };
export type { Metascore };
