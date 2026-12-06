/*
 * GameList Type
 * Represents a list of games separated by ownership status
 */

import type { Game } from '../entities/Game';

/**
 * Type representing games separated by ownership status
 * @interface
 */
interface GameList {
  owned: Game[];
  unowned: Game[];
}

export type { GameList };