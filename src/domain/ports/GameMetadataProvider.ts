/*
 * GameMetadataProvider Port
 * Defines the interface for game metadata providers
 */

import type { GameMetadata } from '../types/GameMetadata';

/**
 * Interface for game metadata provider operations
 * @interface
 */
interface GameMetadataProvider {
  /**
   * The name of the provider
   */
  readonly name: string;

  /**
   * Searches for games by title
   * @param title The game title to search for
   * @returns Promise resolving to an array of game metadata
   */
  search(title: string): Promise<GameMetadata[]>;

  /**
   * Gets game metadata by external ID
   * @param externalId The external ID of the game
   * @returns Promise resolving to the game metadata or null if not found
   */
  getById(externalId: string): Promise<GameMetadata | null>;
}

export type { GameMetadataProvider };