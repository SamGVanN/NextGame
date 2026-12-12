/*
 * Source Value Object
 * Represents where a game was purchased/obtained from
 */

import { ValidationError } from '../errors/ValidationError';

/** Allowed values. The `Source` type is derived from this list, so both always match. */
const SOURCES = [
  'Steam',
  'Battle.net',
  'Epic',
  'GOG',
  'Physical',
  'Xbox Store',
  'PlayStation Store',
  'Nintendo eShop',
  'Other',
] as const;

/** Represents where a game was purchased/obtained from */
type Source = (typeof SOURCES)[number];

/**
 * Type guard: tells whether a string is a valid Source
 * @param value The value to check
 */
function isSource(value: string): value is Source {
  return SOURCES.some((allowed) => allowed === value);
}

/**
 * Creates a Source from a string
 * @param value The raw value
 * @returns The validated Source
 * @throws {ValidationError} If the value is not one of SOURCES
 */
function createSource(value: string): Source {
  if (!isSource(value)) {
    throw new ValidationError(`Invalid source: ${value}`);
  }
  return value;
}

export { SOURCES, createSource, isSource };
export type { Source };
