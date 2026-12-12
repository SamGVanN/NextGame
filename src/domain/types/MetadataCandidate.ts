/*
 * MetadataCandidate Type
 * One search result of a metadata API. The user picks the right one: none is applied automatically.
 */

import type { MetadataProviderId } from './GameMetadata';

/**
 * One search result of a metadata API, with what the user needs to recognise the game
 * @interface
 */
interface MetadataCandidate {
  provider: MetadataProviderId;
  externalId: number;
  title: string;
  releaseDate: string | null;  // ISO YYYY-MM-DD
  coverUrl: string | null;
  platformNames: string[];     // As named by the API, for display only: never stored on the game
}

export type { MetadataCandidate };
