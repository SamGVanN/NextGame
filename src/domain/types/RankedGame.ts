/*
 * RankedGame Type
 * Represents a game with its calculated ranking information
 */

import type { Game } from '../entities/Game';

/**
 * Type representing a game with its ranking information
 * @interface
 */
interface RankedGame {
  game: Game;
  finalScore: number;     // Calculated: manualRank * (owned ? 1 : 2)
  position: number;       // Position in the ranking (1-based)
}

export type { RankedGame };