/*
 * GameRepository Port
 * Persistence of the games (implemented in phase 02)
 */

import type { Game } from '../entities/Game';

/**
 * Persistence of the games of both lists
 * @interface
 */
interface GameRepository {
  /**
   * Finds all games, owned and wish list
   */
  findAll(): Promise<Game[]>;

  /**
   * Finds a game by id
   * @param id The game id
   * @returns The game, or null if it does not exist
   */
  findById(id: string): Promise<Game | null>;

  /**
   * Inserts or updates a game
   * @param game The game to save
   */
  save(game: Game): Promise<void>;

  /**
   * Inserts or updates several games atomically: all are saved or none is
   * (a renumbering touches several games at once)
   * @param games The games to save
   */
  saveAll(games: readonly Game[]): Promise<void>;

  /**
   * Deletes a game. Does nothing if it does not exist.
   * @param id The game id
   */
  delete(id: string): Promise<void>;

  /**
   * Replaces every game atomically by the given ones (backup import and restore):
   * on failure, the previous games are kept
   * @param games The new content of the collection
   */
  replaceAll(games: readonly Game[]): Promise<void>;
}

export type { GameRepository };
