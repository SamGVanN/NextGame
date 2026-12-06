/*
 * Platform Value Object
 * Represents a game platform
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a game platform
 * @typedef {'PC' | 'PS5' | 'Xbox Series X' | 'Switch' | 'PS4' | 'Xbox One' | 'PS3' | 'Xbox 360' | 'Wii U' | 'Wii' | '3DS' | 'PS Vita' | 'Other'} Platform
 */
type Platform = 'PC' | 'PS5' | 'Xbox Series X' | 'Switch' | 'PS4' | 'Xbox One' | 'PS3' | 'Xbox 360' | 'Wii U' | 'Wii' | '3DS' | 'PS Vita' | 'Other';

/**
 * Creates a new Platform instance
 * @param value The platform name
 * @returns Platform instance
 * @throws {ValidationError} If platform is not valid
 */
function createPlatform(value: string): Platform {
  const validPlatforms: Platform[] = ['PC', 'PS5', 'Xbox Series X', 'Switch', 'PS4', 'Xbox One', 'PS3', 'Xbox 360', 'Wii U', 'Wii', '3DS', 'PS Vita'];
  if (!validPlatforms.includes(value as Platform)) {
    throw new ValidationError(`Invalid platform: ${value}`);
  }
  return value as Platform;
}

export { createPlatform };
export type { Platform };