/*
 * Domain Constants
 * Contains constants used throughout the domain layer
 */

/**
 * Maximum allowed value for a Metascore
 */
export const MAX_METASCORE = 100;

/**
 * Minimum allowed value for a Metascore
 */
export const MIN_METASCORE = 0;

/**
 * Minimum allowed value for a ManualRank
 */
export const MIN_MANUAL_RANK = 1;

/**
 * Valid platforms for games
 */
export const VALID_PLATFORMS = [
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
  'Other'
] as const;

export type Platform = typeof VALID_PLATFORMS[number];