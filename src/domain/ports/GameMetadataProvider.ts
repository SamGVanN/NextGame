/*
 * GameMetadataProvider Port
 * A metadata API: RAWG or IGDB (implemented in phase 05)
 */

import type { GameMetadata, MetadataProviderId } from '../types/GameMetadata';
import type { MetadataCandidate } from '../types/MetadataCandidate';

/**
 * A metadata API
 * @interface
 */
interface GameMetadataProvider {
  /** Which API this is */
  readonly id: MetadataProviderId;

  /**
   * Searches games by title
   * @param title The title typed by the user
   * @returns The candidates, for the user to choose from
   */
  search(title: string): Promise<MetadataCandidate[]>;

  /**
   * Gets the details of the candidate the user chose
   * @param externalId The id of the game in this API
   * @returns The metadata, or null if the API does not know this id
   */
  getDetails(externalId: number): Promise<GameMetadata | null>;
}

export type { GameMetadataProvider };
