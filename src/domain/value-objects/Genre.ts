/*
 * Genre Value Object
 * Represents a single game genre
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a game genre
 * @typedef {'Action' | 'Arcade' | 'FPS' | 'RPG' | 'Aventure' | 'Stratégie' | 'Simulation' | 'Course' | 'Sport' | 'Puzzle' | 'Horror' | 'Survival' | 'MMO' | 'Roguelike' | 'Sandbox' | 'Other'} Genre
 */
type Genre = 'Action' | 'Arcade' | 'FPS' | 'RPG' | 'Aventure' | 'Stratégie' | 'Simulation' | 'Course' | 'Sport' | 'Puzzle' | 'Horror' | 'Survival' | 'MMO' | 'Roguelike' | 'Sandbox' | 'Other';

/**
 * Creates a new Genre instance
 * @param value The genre name
 * @returns Genre instance
 * @throws {ValidationError} If genre is not valid
 */
function createGenre(value: string): Genre {
  const validGenres: Genre[] = ['Action', 'Arcade', 'FPS', 'RPG', 'Aventure', 'Stratégie', 'Simulation', 'Course', 'Sport', 'Puzzle', 'Horror', 'Survival', 'MMO', 'Roguelike', 'Sandbox'];
  if (!validGenres.includes(value as Genre)) {
    throw new ValidationError(`Invalid genre: ${value}`);
  }
  return value as Genre;
}

export { createGenre };
export type { Genre };