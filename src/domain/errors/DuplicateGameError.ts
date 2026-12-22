/*
 * DuplicateGameError
 * Error thrown when a game would get the title of another game of the library
 */

import { ValidationError } from './ValidationError';

/**
 * Error thrown when a game would get the title of another game of the library
 * @class
 */
class DuplicateGameError extends ValidationError {
  /** The title of the game already in the library, as stored */
  readonly existingTitle: string;

  constructor(existingTitle: string) {
    super(`A game with this title is already in the library: ${existingTitle}`);
    this.name = 'DuplicateGameError';
    this.existingTitle = existingTitle;
  }
}

export { DuplicateGameError };
