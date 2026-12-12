/*
 * GameStatus Value Object
 * Represents the current status of a game in the user's collection
 */

import { ValidationError } from '../errors/ValidationError';

/** Allowed values. The `GameStatus` type is derived from this list, so both always match. */
const GAME_STATUSES = [
  'À faire',
  'En cours',
  'Terminé',
  'DNF',
  'Abandonné',
  'En pause',
] as const;

/** Represents the current status of a game in the user's collection */
type GameStatus = (typeof GAME_STATUSES)[number];

/**
 * Type guard: tells whether a string is a valid GameStatus
 * @param value The value to check
 */
function isGameStatus(value: string): value is GameStatus {
  return GAME_STATUSES.some((allowed) => allowed === value);
}

/**
 * Creates a GameStatus from a string
 * @param value The raw value
 * @returns The validated GameStatus
 * @throws {ValidationError} If the value is not one of GAME_STATUSES
 */
function createGameStatus(value: string): GameStatus {
  if (!isGameStatus(value)) {
    throw new ValidationError(`Invalid game status: ${value}`);
  }
  return value;
}

export { GAME_STATUSES, createGameStatus, isGameStatus };
export type { GameStatus };
