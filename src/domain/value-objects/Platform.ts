/*
 * Platform Value Object
 * Represents a game platform
 */

import { ValidationError } from '../errors/ValidationError';

/** Allowed values. The `Platform` type is derived from this list, so both always match. */
const PLATFORMS = [
  'PC',
  'PS5',
  'Xbox Series X',
  'Switch',
  'PS4',
  'Xbox One',
  'PS3',
  'Xbox 360',
  'Wii U',
  'Wii',
  '3DS',
  'PS Vita',
  'Other',
] as const;

/** Represents a game platform */
type Platform = (typeof PLATFORMS)[number];

/**
 * Type guard: tells whether a string is a valid Platform
 * @param value The value to check
 */
function isPlatform(value: string): value is Platform {
  return PLATFORMS.some((allowed) => allowed === value);
}

/**
 * Creates a Platform from a string
 * @param value The raw value
 * @returns The validated Platform
 * @throws {ValidationError} If the value is not one of PLATFORMS
 */
function createPlatform(value: string): Platform {
  if (!isPlatform(value)) {
    throw new ValidationError(`Invalid platform: ${value}`);
  }
  return value;
}

export { PLATFORMS, createPlatform, isPlatform };
export type { Platform };
