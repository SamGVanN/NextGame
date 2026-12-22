/*
 * DuplicateGameError
 * Error thrown when a game would be the same as another game of the library: same title, same
 * RAWG id or same IGDB id
 */

import { ValidationError } from './ValidationError';

/** The field two games share when they are the same game */
type SameGameField = 'title' | 'rawgId' | 'igdbId';

const FIELD_NAMES: Record<SameGameField, string> = { title: 'title', rawgId: 'RAWG id', igdbId: 'IGDB id' };

/**
 * Error thrown when a game would be the same as another game of the library
 * @class
 */
class DuplicateGameError extends ValidationError {
  /** The title of the game already in the library, as stored */
  readonly existingTitle: string;
  /** The field both games share */
  readonly by: SameGameField;

  constructor(existingTitle: string, by: SameGameField) {
    super(`A game with this ${FIELD_NAMES[by]} is already in the library: ${existingTitle}`);
    this.name = 'DuplicateGameError';
    this.existingTitle = existingTitle;
    this.by = by;
  }
}

export { DuplicateGameError };
export type { SameGameField };
