/*
 * Metascore Value Object
 * Represents a Metacritic score (0-100 or null)
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a Metacritic score
 * @typedef {number & { readonly __brand: 'Metascore' }} Metascore
 */
type Metascore = number & { readonly __brand: 'Metascore' };

/**
 * Creates a new Metascore instance
 * @param value The Metacritic score (0-100 or null)
 * @returns Metascore instance or null
 * @throws {ValidationError} If value is outside 0-100 range
 */
function createMetascore(value: number | null): Metascore | null {
  if (value === null) return null;
  if (value < 0 || value > 100) throw new ValidationError("Metascore must be between 0 and 100");
  return value as Metascore;
}

export { createMetascore };
export type { Metascore };