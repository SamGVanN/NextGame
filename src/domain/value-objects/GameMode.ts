/*
 * GameMode Value Object
 * A way of playing a game. A "PvP/PvE" game carries both `pvp` and `pve`.
 */

import { ValidationError } from '../errors/ValidationError';

/** Allowed codes. The `GameMode` type is derived from this list, so both always match. */
const GAME_MODES = ['solo', 'coop', 'pvp', 'pve'] as const;

/** A way of playing a game */
type GameMode = (typeof GAME_MODES)[number];

/** Labels shown to the user */
const GAME_MODE_LABELS: Readonly<Record<GameMode, string>> = {
  solo: 'Solo',
  coop: 'Coop',
  pvp: 'PvP',
  pve: 'PvE',
};

/**
 * Type guard: tells whether a string is a valid GameMode code
 * @param value The value to check
 */
function isGameMode(value: string): value is GameMode {
  return GAME_MODES.some((allowed) => allowed === value);
}

/**
 * Creates a GameMode from a string
 * @param value The raw code
 * @returns The validated GameMode
 * @throws {ValidationError} If the value is not one of GAME_MODES
 */
function createGameMode(value: string): GameMode {
  if (!isGameMode(value)) {
    throw new ValidationError(`Invalid game mode: ${value}`);
  }
  return value;
}

export { GAME_MODES, GAME_MODE_LABELS, createGameMode, isGameMode };
export type { GameMode };
