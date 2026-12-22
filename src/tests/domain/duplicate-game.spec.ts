/*
 * Duplicate game tests: a game is kept once in the library, whatever its list. Two games are the
 * same when they have the same title, the same RAWG id or the same IGDB id.
 */

import { describe, it, expect } from 'vitest';
import { DuplicateGameError } from '../../domain/errors/DuplicateGameError';
import { ValidationError } from '../../domain/errors/ValidationError';
import { assertNotInLibrary, findSameGame, type GameIdentity } from '../../domain/services/duplicateGame.service';
import { makeGame } from './gameFactory';

const ID_1 = '00000000-0000-4000-8000-000000000001';
const ID_2 = '00000000-0000-4000-8000-000000000002';
const ID_3 = '00000000-0000-4000-8000-000000000003';

const library = [
  makeGame({ id: ID_1, title: 'The Witcher 3: Wild Hunt', rawgId: 3328, igdbId: 1942 }),
  makeGame({ id: ID_2, title: 'Ōkami', owned: false, sourceId: null, rawgId: 4166 }),
  makeGame({ id: ID_3, title: 'Celeste' }),
];

/** The id of the other game found and the field they share, or null */
function same(identity: GameIdentity, exceptId: string | null = null): [string, string] | null {
  const found = findSameGame(library, identity, exceptId);
  return found === null ? null : [found.game.id, found.by];
}

describe('findSameGame by title', () => {
  it('finds the game with the same title, case, accents and punctuation ignored', () => {
    expect(same({ title: '  the witcher 3 - WILD HUNT ' })).toEqual([ID_1, 'title']);
    expect(same({ title: 'Okami' })).toEqual([ID_2, 'title']);
  });

  it('looks in both lists', () => {
    expect(findSameGame(library, { title: 'ŌKAMI' })?.game.owned).toBe(false);
  });

  it('does not take a title that only contains another one', () => {
    expect(same({ title: 'Okami HD' })).toBeNull();
    expect(same({ title: 'The Witcher 3' })).toBeNull();
  });

  it('lets a game keep its own title, written another way', () => {
    expect(same({ title: 'okami' }, ID_2)).toBeNull();
    expect(same({ title: 'okami' }, ID_1)).toEqual([ID_2, 'title']);
  });

  it('finds nothing for an empty title or an empty library', () => {
    expect(same({ title: ' -- ' })).toBeNull();
    expect(findSameGame([], { title: 'Okami' })).toBeNull();
  });
});

describe('findSameGame by id', () => {
  it('finds the game with the same RAWG id, or the same IGDB id, whatever the title', () => {
    expect(same({ title: 'Witcher III', rawgId: 3328 })).toEqual([ID_1, 'rawgId']);
    expect(same({ title: 'Witcher III', igdbId: 1942 })).toEqual([ID_1, 'igdbId']);
    expect(same({ rawgId: 4166 })).toEqual([ID_2, 'rawgId']);
  });

  it('does not mix the RAWG and IGDB ids', () => {
    expect(same({ igdbId: 3328 })).toBeNull();
    expect(same({ rawgId: 1942 })).toBeNull();
  });

  it('never takes a missing id as the same game', () => {
    // Ōkami and Celeste have no IGDB id, Celeste no RAWG id
    expect(same({ title: 'Hades', rawgId: null, igdbId: null })).toBeNull();
  });

  it('names the title first, then the RAWG id, then the IGDB id', () => {
    expect(same({ title: 'Celeste', rawgId: 3328, igdbId: 1942 })).toEqual([ID_3, 'title']);
    expect(same({ title: 'Hades', rawgId: 4166, igdbId: 1942 })).toEqual([ID_2, 'rawgId']);
  });

  it('lets a game keep its own ids', () => {
    expect(same({ title: 'The Witcher 3: Wild Hunt', rawgId: 3328, igdbId: 1942 }, ID_1)).toBeNull();
  });

  it('compares only the fields given', () => {
    expect(same({})).toBeNull();
    expect(same({ igdbId: 1942 }, ID_2)).toEqual([ID_1, 'igdbId']);
  });
});

describe('assertNotInLibrary', () => {
  it.each([
    { by: 'title', identity: { title: 'okami' }, message: 'A game with this title is already in the library: Ōkami' },
    { by: 'rawgId', identity: { rawgId: 4166 }, message: 'A game with this RAWG id is already in the library: Ōkami' },
    {
      by: 'igdbId',
      identity: { igdbId: 1942 },
      message: 'A game with this IGDB id is already in the library: The Witcher 3: Wild Hunt',
    },
  ])('refuses the $by of another game, and names that game as stored', ({ by, identity, message }) => {
    let caught: unknown;
    try {
      assertNotInLibrary(library, identity);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(DuplicateGameError);
    expect(caught).toBeInstanceOf(ValidationError);
    expect(caught).toMatchObject({ name: 'DuplicateGameError', by, message });
  });

  it('accepts a new game, and the own title and ids of a changed game', () => {
    expect(() => assertNotInLibrary(library, { title: 'Hades', rawgId: 1, igdbId: 2 })).not.toThrow();
    expect(() => assertNotInLibrary(library, { title: 'OKAMI', rawgId: 4166 }, ID_2)).not.toThrow();
  });
});
