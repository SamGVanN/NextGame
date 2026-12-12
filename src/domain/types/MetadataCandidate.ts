/*
 * MetadataCandidate Type
 * One search result of a metadata API, with all its metadata. The user picks the right one:
 * none is applied automatically.
 */

import type { GameMetadata } from './GameMetadata';

/**
 * One search result of a metadata API, with what the user needs to recognise the game
 * @interface
 */
interface MetadataCandidate extends GameMetadata {
  platformNames: string[];     // As named by the API, for display only: never stored on the game
}

export type { MetadataCandidate };
