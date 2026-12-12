/*
 * GameMetadata Type
 * Details of a game from a metadata API, for the fields an API may fill.
 * Platforms, sources and genres are left out on purpose: they follow the user's own lists.
 */

import type { Metascore } from '../value-objects/Metascore';

/** Metadata APIs that can enrich a game */
type MetadataProviderId = 'rawg' | 'igdb';

/**
 * Details of a game from a metadata API
 * @interface
 */
interface GameMetadata {
  provider: MetadataProviderId;
  externalId: number;          // Stored in rawgId or igdbId, depending on the provider
  title: string;
  metascore: Metascore | null;
  coverUrl: string | null;
  releaseDate: string | null;  // ISO YYYY-MM-DD
}

export type { GameMetadata, MetadataProviderId };
