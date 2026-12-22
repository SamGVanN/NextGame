/*
 * Duplicate game tests: a game is kept once in the library, whatever its list
 */

import { describe, it, expect } from 'vitest';
import { DuplicateGameError } from '../../domain/errors/DuplicateGameError';
import { ValidationError } from '../../domain/errors/ValidationError';
import { assertTitleIsFree, findSameTitle } from '../../domain/services/duplicateGame.service';
import { makeGame } from './gameFactory';

const ID_1 = '00000000-0000-4000-8000-000000000001';
const ID_2 = '00000000-0000-4000-8000-000000000002';

const library = [
  makeGame({ id: ID_1, title: 'The Witcher 3: Wild Hunt' }),
  makeGame({ id: ID_2, title: 'Ōkami', owned: false, sourceId: null }),
];

describe('findSameTitle', () => {
  it('finds the game with the same title, case, accents and punctuation ignored', () => {
    expect(findSameTitle(library, '  the witcher 3 - WILD HUNT ')?.id).toBe(ID_1);
    expect(findSameTitle(library, 'Okami')?.id).toBe(ID_2);
  });

  it('looks in both lists', () => {
    expect(findSameTitle(library, 'ŌKAMI')?.owned).toBe(false);
  });

  it('does not take a title that only contains another one', () => {
    expect(findSameTitle(library, 'Okami HD')).toBeNull();
    expect(findSameTitle(library, 'The Witcher 3')).toBeNull();
  });

  it('lets a game keep its own title, written another way', () => {
    expect(findSameTitle(library, 'okami', ID_2)).toBeNull();
    expect(findSameTitle(library, 'okami', ID_1)?.id).toBe(ID_2);
  });

  it('finds nothing for an empty title or an empty library', () => {
    expect(findSameTitle(library, ' -- ')).toBeNull();
    expect(findSameTitle([], 'Okami')).toBeNull();
  });
});

describe('assertTitleIsFree', () => {
  it('refuses the title of another game, and names that game as stored', () => {
    expect(() => assertTitleIsFree(library, 'okami')).toThrow(DuplicateGameError);
    try {
      assertTitleIsFree(library, 'okami');
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect(error).toMatchObject({ name: 'DuplicateGameError', existingTitle: 'Ōkami' });
      expect((error as Error).message).toBe('A game with this title is already in the library: Ōkami');
    }
  });

  it('accepts a new title, and the own title of a renamed game', () => {
    expect(() => assertTitleIsFree(library, 'Hades')).not.toThrow();
    expect(() => assertTitleIsFree(library, 'OKAMI', ID_2)).not.toThrow();
  });
});
