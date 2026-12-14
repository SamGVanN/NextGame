/*
 * GameMetadata Type
 * What a metadata API knows about a game, for the fields an API may fill.
 * Platforms, sources and genres are left out on purpose: they follow the user's own lists.
 */

import type { Metascore } from '../value-objects/Metascore';
import type { ReleaseState } from '../value-objects/ReleaseState';

/** Metadata APIs that can enrich a game */
type MetadataProviderId = 'rawg' | 'igdb';

/**
 * What a metadata API knows about a game
 * @interface
 */
interface GameMetadata {
  provider: MetadataProviderId;
  externalId: number;                  // Stored in rawgId or igdbId, depending on the provider
  title: string;                       // To recognise the game: never applied to an existing game
  metascore: Metascore | null;
  coverUrl: string | null;             // Portrait image
  bannerUrl: string | null;            // Landscape image
  releaseDate: string | null;          // ISO YYYY-MM-DD
  releaseState: ReleaseState | null;   // Proposed state: 'tba' when the API says so, null when it says nothing
}

export type { GameMetadata, MetadataProviderId };
