/*
 * GameStatus Value Object
 * Represents the current status of a game in the user's collection
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a game status
 * @typedef {'À faire' | 'En cours' | 'Terminé' | 'DNF' | 'Abandonné' | 'En pause'} GameStatus
 */
type GameStatus = 'À faire' | 'En cours' | 'Terminé' | 'DNF' | 'Abandonné' | 'En pause';

/**
 * Creates a new GameStatus instance
 * @param value The game status
 * @returns GameStatus instance
 * @throws {ValidationError} If status is not valid
 */
function createGameStatus(value: string): GameStatus {
  const validStatuses: GameStatus[] = ['À faire', 'En cours', 'Terminé', 'DNF', 'Abandonné', 'En pause'];
  if (!validStatuses.includes(value as GameStatus)) {
    throw new ValidationError(`Invalid game status: ${value}`);
  }
  return value as GameStatus;
}

export { createGameStatus };
export type { GameStatus };