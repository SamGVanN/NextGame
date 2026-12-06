/*
 * GameRepository Port
 * Defines the interface for game data persistence
 */

import type { Game } from '../entities/Game';

/**
 * Interface for game data persistence operations
 * @interface
 */
interface GameRepository {
  /**
   * Finds all games
   * @returns Promise resolving to an array of games
   */
  findAll(): Promise<Game[]>;

  /**
   * Finds a game by ID
   * @param id The game ID
   * @returns Promise resolving to the game or null if not found
   */
  findById(id: string): Promise<Game | null>;

  /**
   * Finds games by ownership status
   * @param owned Whether to find owned or unowned games
   * @returns Promise resolving to an array of games
   */
  findByOwned(owned: boolean): Promise<Game[]>;

  /**
   * Saves a game
   * @param game The game to save
   * @returns Promise resolving when complete
   */
  save(game: Game): Promise<void>;

  /**
   * Saves multiple games
   * @param games The games to save
   * @returns Promise resolving when complete
   */
  saveAll(games: Game[]): Promise<void>;

  /**
   * Deletes a game by ID
   * @param id The game ID to delete
   * @returns Promise resolving when complete
   */
  delete(id: string): Promise<void>;

  /**
   * Deletes all games
   * @returns Promise resolving when complete
   */
  deleteAll(): Promise<void>;
}

export type { GameRepository };