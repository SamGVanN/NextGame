/*
 * GameMode Value Object
 * Represents the game mode(s) supported by a game
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a game mode
 * @typedef {'Solo' | 'Multijoueur' | 'Coop' | 'PvP' | 'PvE' | 'PvP/PvE'} GameMode
 */
type GameMode = 'Solo' | 'Multijoueur' | 'Coop' | 'PvP' | 'PvE' | 'PvP/PvE';

/**
 * Creates a new GameMode instance
 * @param value The game mode
 * @returns GameMode instance
 * @throws {ValidationError} If game mode is not valid
 */
function createGameMode(value: string): GameMode {
  const validModes: GameMode[] = ['Solo', 'Multijoueur', 'Coop', 'PvP', 'PvE', 'PvP/PvE'];
  if (!validModes.includes(value as GameMode)) {
    throw new ValidationError(`Invalid game mode: ${value}`);
  }
  return value as GameMode;
}

export { createGameMode };
export type { GameMode };