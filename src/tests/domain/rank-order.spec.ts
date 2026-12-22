/*
 * Rank Order Service Tests
 * After every operation, the ranks of each list must be 1..N with no gap (PRD phase 01)
 */

import { describe, it, expect } from 'vitest';
import {
  insertGame,
  changeOwned,
  changeStatus,
  moveGame,
  removeGame,
} from '../../domain/services/rankOrder.service';
import type { Game } from '../../domain/entities/Game';
import type { ManualRank } from '../../domain/value-objects/ManualRank';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import { ValidationError } from '../../domain/errors/ValidationError';
import { expectContiguous } from '../helpers/expectContiguous';
import { SOURCE_STEAM, makeGame, rank } from './gameFactory';

const BEFORE = new Date('2026-01-01T00:00:00Z');
const NOW = new Date('2026-12-12T12:00:00Z');

/**
 * Readable fixed UUID v4 for test game n (1-99)
 * @param n Game number
 */
function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

/** An owned or wish-list game with a stable id and an old modification date */
function game(n: number, overrides: Parameters<typeof makeGame>[0] = {}): Game {
  return makeGame({ id: id(n), title: `Game ${n}`, createdAt: BEFORE, updatedAt: BEFORE, ...overrides });
}

/** Owned games 1, 2, 3 ranked 1, 2, 3; wish-list games 11, 12 ranked 1, 2; finished game 20 */
function collection(): Game[] {
  return [
    game(1, { manualRank: rank(1), sourceId: SOURCE_STEAM }),
    game(2, { manualRank: rank(2) }),
    game(3, { manualRank: rank(3) }),
    game(11, { owned: false, manualRank: rank(1) }),
    game(12, { owned: false, manualRank: rank(2) }),
    game(20, { status: 'finished', manualRank: null }),
  ];
}

/**
 * Ids of one list ordered by rank
 * @param owned The list
 */
function listOf(games: readonly Game[], owned: boolean): string[] {
  return games
    .filter((candidate) => candidate.owned === owned && candidate.manualRank !== null)
    .sort((a, b) => (a.manualRank ?? 0) - (b.manualRank ?? 0))
    .map((candidate) => candidate.id);
}

function byId(games: readonly Game[], n: number): Game {
  const found = games.find((candidate) => candidate.id === id(n));
  if (found === undefined) throw new Error(`Game ${n} missing from the result`);
  return found;
}

describe('insertGame', () => {
  it('puts a new rankable owned game at the end of the owned games, whatever rank it was created with', () => {
    const result = insertGame(collection(), game(4, { manualRank: rank(1) }), NOW);
    expect(listOf(result, true)).toEqual([id(1), id(2), id(3), id(4)]);
    expect(listOf(result, false)).toEqual([id(11), id(12)]);
    expectContiguous(result);
  });

  it('puts a new wish-list game at the top of the wish list, whatever rank it was created with', () => {
    const result = insertGame(collection(), game(13, { owned: false, manualRank: rank(5) }), NOW);
    expect(listOf(result, false)).toEqual([id(13), id(11), id(12)]);
    expect(listOf(result, true)).toEqual([id(1), id(2), id(3)]);
    expectContiguous(result);
  });

  it('adds a finished game without rank, to the wish list as to the owned games', () => {
    const wished = insertGame(collection(), game(22, { owned: false, status: 'finished', manualRank: null }), NOW);
    expect(byId(wished, 22).manualRank).toBeNull();
    expect(listOf(wished, false)).toEqual([id(11), id(12)]);
    const result = insertGame(collection(), game(21, { status: 'abandoned', manualRank: null }), NOW);
    expect(byId(result, 21).manualRank).toBeNull();
    expect(listOf(result, true)).toEqual([id(1), id(2), id(3)]);
    expectContiguous(result);
  });

  it('only dates the games whose rank changed: none before the end, every one below the top', () => {
    const games = collection();
    const result = insertGame(games, game(4, { manualRank: rank(1) }), NOW);
    expect(byId(result, 4).updatedAt).toBe(NOW);
    // Unchanged games are returned as is, so a use case can save only what changed
    expect(byId(result, 1)).toBe(byId(games, 1));
    expect(byId(result, 1).updatedAt).toBe(BEFORE);
    const wished = insertGame(games, game(13, { owned: false }), NOW);
    expect([byId(wished, 11), byId(wished, 12)].map((moved) => [moved.manualRank, moved.updatedAt])).toEqual([
      [2, NOW],
      [3, NOW],
    ]);
    expect(byId(wished, 1)).toBe(byId(games, 1));
  });

  it('refuses a second game with the same id', () => {
    expect(() => insertGame(collection(), game(2), NOW)).toThrow(ValidationError);
  });
});

describe('removeGame', () => {
  it('closes the gap left in the list', () => {
    const result = removeGame(collection(), id(2), NOW);
    expect(result.map((candidate) => candidate.id)).not.toContain(id(2));
    expect(listOf(result, true)).toEqual([id(1), id(3)]);
    expect(byId(result, 3).manualRank).toBe(2);
    expect(byId(result, 3).updatedAt).toBe(NOW);
    expectContiguous(result);
  });

  it('leaves the other list alone', () => {
    const games = collection();
    const result = removeGame(games, id(1), NOW);
    expect(byId(result, 11)).toBe(byId(games, 11));
    expectContiguous(result);
  });

  it('removes a finished game without renumbering anything', () => {
    const games = collection();
    const result = removeGame(games, id(20), NOW);
    expect(result).toEqual(games.filter((candidate) => candidate.id !== id(20)));
  });

  it('throws NotFoundError for an unknown game', () => {
    expect(() => removeGame(collection(), id(99), NOW)).toThrow(NotFoundError);
  });
});

describe('moveGame', () => {
  it('moves a game down; the games in between move up', () => {
    const result = moveGame(collection(), id(1), rank(3), NOW);
    expect(listOf(result, true)).toEqual([id(2), id(3), id(1)]);
    expectContiguous(result);
  });

  it('moves a game up; the games in between move down', () => {
    const result = moveGame(collection(), id(3), rank(1), NOW);
    expect(listOf(result, true)).toEqual([id(3), id(1), id(2)]);
    expectContiguous(result);
  });

  it('changes nothing when the rank is the same', () => {
    const games = collection();
    expect(moveGame(games, id(2), rank(2), NOW)).toEqual(games);
  });

  it('only moves inside the list of the game', () => {
    const result = moveGame(collection(), id(12), rank(1), NOW);
    expect(listOf(result, false)).toEqual([id(12), id(11)]);
    expect(listOf(result, true)).toEqual([id(1), id(2), id(3)]);
    expectContiguous(result);
  });

  it('refuses a rank beyond the end of the list', () => {
    expect(() => moveGame(collection(), id(1), rank(4), NOW)).toThrow(ValidationError);
  });

  it('refuses a rank that bypassed the factory', () => {
    expect(() => moveGame(collection(), id(1), 0 as ManualRank, NOW)).toThrow(ValidationError);
  });

  it('refuses to move a finished game', () => {
    expect(() => moveGame(collection(), id(20), rank(1), NOW)).toThrow(ValidationError);
  });

  it('throws NotFoundError for an unknown game', () => {
    expect(() => moveGame(collection(), id(99), rank(1), NOW)).toThrow(NotFoundError);
  });
});

describe('changeStatus', () => {
  it.each(['finished', 'abandoned'] as const)('removes the rank of a %s game and renumbers', (status) => {
    const result = changeStatus(collection(), id(1), status, NOW);
    expect(byId(result, 1)).toMatchObject({ status, manualRank: null, updatedAt: NOW });
    expect(listOf(result, true)).toEqual([id(2), id(3)]);
    expectContiguous(result);
  });

  it('puts a game made rankable again at the end of its list', () => {
    const result = changeStatus(collection(), id(20), 'todo', NOW);
    expect(byId(result, 20)).toMatchObject({ status: 'todo', manualRank: 4, updatedAt: NOW });
    expect(listOf(result, true)).toEqual([id(1), id(2), id(3), id(20)]);
    expectContiguous(result);
  });

  it('keeps the rank when the game stays rankable', () => {
    const result = changeStatus(collection(), id(2), 'playing', NOW);
    expect(byId(result, 2)).toMatchObject({ status: 'playing', manualRank: 2, updatedAt: NOW });
    expect(listOf(result, true)).toEqual([id(1), id(2), id(3)]);
    expectContiguous(result);
  });

  it('keeps no rank when the game stays unranked', () => {
    const result = changeStatus(collection(), id(20), 'abandoned', NOW);
    expect(byId(result, 20)).toMatchObject({ status: 'abandoned', manualRank: null });
    expectContiguous(result);
  });

  it('changes nothing when the status is the same', () => {
    const games = collection();
    const result = changeStatus(games, id(2), 'todo', NOW);
    expect(result).toEqual(games);
    expect(result).not.toBe(games);
  });

  it('throws NotFoundError for an unknown game', () => {
    expect(() => changeStatus(collection(), id(99), 'todo', NOW)).toThrow(NotFoundError);
  });
});

describe('changeOwned', () => {
  it('moves an owned game to the end of the wish list, without source', () => {
    const result = changeOwned(collection(), id(1), false, NOW);
    expect(byId(result, 1)).toMatchObject({ owned: false, sourceId: null, manualRank: 3, updatedAt: NOW });
    expect(listOf(result, true)).toEqual([id(2), id(3)]);
    expect(listOf(result, false)).toEqual([id(11), id(12), id(1)]);
    expectContiguous(result);
  });

  it('moves a wish-list game to the top of the owned games: the others shift down by one', () => {
    const result = changeOwned(collection(), id(12), true, NOW);
    expect(byId(result, 12)).toMatchObject({ owned: true, sourceId: null, manualRank: 1, updatedAt: NOW });
    expect(listOf(result, true)).toEqual([id(12), id(1), id(2), id(3)]);
    expect(byId(result, 3)).toMatchObject({ manualRank: 4, updatedAt: NOW });
    expect(listOf(result, false)).toEqual([id(11)]);
    expectContiguous(result);
  });

  it('moves a finished wish-list game to the owned games without giving it a rank', () => {
    const games = [...collection(), game(21, { owned: false, status: 'abandoned', manualRank: null })];
    const result = changeOwned(games, id(21), true, NOW);
    expect(byId(result, 21)).toMatchObject({ owned: true, manualRank: null });
    expect(listOf(result, true)).toEqual([id(1), id(2), id(3)]);
    expect(byId(result, 1)).toBe(games[0]);
    expectContiguous(result);
  });

  it('moves a finished game without giving it a rank', () => {
    const result = changeOwned(collection(), id(20), false, NOW);
    expect(byId(result, 20)).toMatchObject({ owned: false, manualRank: null });
    expect(listOf(result, false)).toEqual([id(11), id(12)]);
    expectContiguous(result);
  });

  it('changes nothing when the list is the same', () => {
    const games = collection();
    expect(changeOwned(games, id(1), true, NOW)).toEqual(games);
  });

  it('gives its source to a game that becomes owned', () => {
    const result = changeOwned(collection(), id(12), true, NOW, SOURCE_STEAM);
    expect(byId(result, 12)).toMatchObject({ owned: true, sourceId: SOURCE_STEAM, manualRank: 1 });
  });

  it('refuses a source for a game that does not become owned', () => {
    expect(() => changeOwned(collection(), id(1), false, NOW, SOURCE_STEAM)).toThrow(ValidationError);
    expect(() => changeOwned(collection(), id(1), true, NOW, SOURCE_STEAM)).toThrow(ValidationError);
  });

  it('refuses a source id that is not a UUID v4', () => {
    expect(() => changeOwned(collection(), id(12), true, NOW, 'Steam')).toThrow(ValidationError);
  });

  it('throws NotFoundError for an unknown game', () => {
    expect(() => changeOwned(collection(), id(99), true, NOW)).toThrow(NotFoundError);
  });
});

describe('inconsistent ranks read from storage', () => {
  it('come back to 1..N, keeping their order, on the next operation', () => {
    const games = [
      game(1, { manualRank: rank(5) }),
      game(2, { manualRank: rank(9) }),
      game(3, { manualRank: rank(7) }),
    ];
    const result = insertGame(games, game(4), NOW);
    expect(listOf(result, true)).toEqual([id(1), id(3), id(2), id(4)]);
    expectContiguous(result);
  });

  it('break ties on equal ranks by title, then by id', () => {
    const games = [
      game(3, { title: 'Same', manualRank: rank(1) }),
      game(2, { title: 'Same', manualRank: rank(1) }),
      game(1, { title: 'Zelda', manualRank: rank(1) }),
      game(4, { title: 'Alan Wake', manualRank: rank(1) }),
    ];
    const result = removeGame([...games, game(5, { manualRank: rank(2) })], id(5), NOW);
    expect(listOf(result, true)).toEqual([id(4), id(2), id(3), id(1)]);
    expectContiguous(result);
  });
});

describe('purity', () => {
  it('never modifies the input array or its games', () => {
    const games = collection();
    const snapshot = structuredClone(games);
    insertGame(games, game(4), NOW);
    removeGame(games, id(1), NOW);
    moveGame(games, id(1), rank(3), NOW);
    changeStatus(games, id(1), 'finished', NOW);
    changeOwned(games, id(1), false, NOW);
    expect(games).toEqual(snapshot);
  });
});
