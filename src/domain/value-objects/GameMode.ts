/*
 * GameMode Value Object
 * Represents a game mode supported by a game
 */

import { ValidationError } from '../errors/ValidationError';

/** Allowed values. The `GameMode` type is derived from this list, so both always match. */
const GAME_MODES = [
  'Solo',
  'Multijoueur',
  'Coop',
  'PvP',
  'PvE',
  'PvP/PvE',
] as const;

/** Represents a game mode supported by a game */
type GameMode = (typeof GAME_MODES)[number];

/**
 * Type guard: tells whether a string is a valid GameMode
 * @param value The value to check
 */
function isGameMode(value: string): value is GameMode {
  return GAME_MODES.some((allowed) => allowed === value);
}

/**
 * Creates a GameMode from a string
 * @param value The raw value
 * @returns The validated GameMode
 * @throws {ValidationError} If the value is not one of GAME_MODES
 */
function createGameMode(value: string): GameMode {
  if (!isGameMode(value)) {
    throw new ValidationError(`Invalid game mode: ${value}`);
  }
  return value;
}

export { GAME_MODES, createGameMode, isGameMode };
export type { GameMode };
