/*
 * Genre Value Object
 * Represents a single game genre
 */

import { ValidationError } from '../errors/ValidationError';

/** Allowed values. The `Genre` type is derived from this list, so both always match. */
const GENRES = [
  'Action',
  'Arcade',
  'FPS',
  'RPG',
  'Aventure',
  'Stratégie',
  'Simulation',
  'Course',
  'Sport',
  'Puzzle',
  'Horror',
  'Survival',
  'MMO',
  'Roguelike',
  'Sandbox',
  'Other',
] as const;

/** Represents a single game genre */
type Genre = (typeof GENRES)[number];

/**
 * Type guard: tells whether a string is a valid Genre
 * @param value The value to check
 */
function isGenre(value: string): value is Genre {
  return GENRES.some((allowed) => allowed === value);
}

/**
 * Creates a Genre from a string
 * @param value The raw value
 * @returns The validated Genre
 * @throws {ValidationError} If the value is not one of GENRES
 */
function createGenre(value: string): Genre {
  if (!isGenre(value)) {
    throw new ValidationError(`Invalid genre: ${value}`);
  }
  return value;
}

export { GENRES, createGenre, isGenre };
export type { Genre };
