/*
 * GameMetadataProvider Port
 * A metadata API: RAWG (search and addition of games) or IGDB (manual complement)
 */

import type { MetadataProviderId } from '../types/GameMetadata';
import type { MetadataCandidate } from '../types/MetadataCandidate';

/**
 * A metadata API
 * @interface
 */
interface GameMetadataProvider {
  /** Which API this is */
  readonly id: MetadataProviderId;

  /**
   * Searches games by title. A candidate carries all its metadata: applying it needs no other call.
   * @param title The title typed by the user
   * @returns The candidates, for the user to choose from; empty if the API knows no such game
   * @throws {ProviderError} If the API is not configured, refuses the credentials, cannot be
   *   reached or answers something unexpected (src/application/errors/ProviderError.ts)
   */
  search(title: string): Promise<MetadataCandidate[]>;
}

export type { GameMetadataProvider };
