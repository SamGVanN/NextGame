/*
 * getRanking and listGames use case tests
 */

import { describe, it, expect } from 'vitest';
import { makeGetRanking } from '../../../application/use-cases/getRanking.useCase';
import { makeListGames } from '../../../application/use-cases/listGames.useCase';
import type { Game } from '../../../domain/entities/Game';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { rank } from '../../domain/gameFactory';
import { collection, createTestDependencies, storedGame, testId } from '../testDependencies';

/** collection() plus abandoned games titled to sort before the finished one */
function withAbandoned(): Game[] {
  return [
    ...collection(),
    storedGame(21, { title: 'Aardvark', status: 'abandoned', manualRank: null, owned: false }),
    storedGame(22, { title: 'Abzû', status: 'abandoned', manualRank: null }),
  ];
}

/** A rankable game whose rank was lost behind the factories' back */
function corrupted(): Game {
  // `as`: corrupted data on purpose
  return { ...storedGame(30), manualRank: null } as Game;
}

describe('getRanking', () => {
  it('ranks the games of both lists as ranking-rules.md says', async () => {
    const deps = createTestDependencies(collection());
    const ranking = await makeGetRanking(deps)({ showFinished: false });
    // Scores: 1 → 1, 2 → 2, 11 → 2 (wish list), 3 → 3, 12 → 4
    expect(ranking.ranked.map((entry) => [entry.game.id, entry.finalScore, entry.position])).toEqual([
      [testId(1), 1, 1],
      [testId(2), 2, 2],
      [testId(11), 2, 3],
      [testId(3), 3, 4],
      [testId(12), 4, 5],
    ]);
    expect(ranking.finished).toEqual([]);
  });

  it('adds the finished and abandoned games by title on demand, without shifting the positions', async () => {
    const deps = createTestDependencies(withAbandoned());
    const hidden = await makeGetRanking(deps)({ showFinished: false });
    const shown = await makeGetRanking(deps)({ showFinished: true });
    expect(shown.ranked).toEqual(hidden.ranked);
    expect(shown.finished.map((game) => game.id)).toEqual([testId(21), testId(22), testId(20)]);
  });

  it('returns an empty ranking for an empty collection', async () => {
    const ranking = await makeGetRanking(createTestDependencies())({ showFinished: true });
    expect(ranking).toEqual({ ranked: [], finished: [] });
  });

  it('refuses an invalid input and corrupted data', async () => {
    // `as`: invalid input on purpose
    await expect(makeGetRanking(createTestDependencies())({} as never)).rejects.toThrow(ValidationError);
    const deps = createTestDependencies([corrupted()]);
    await expect(makeGetRanking(deps)({ showFinished: false })).rejects.toThrow(/Corrupted game/);
  });
});

describe('listGames', () => {
  it('returns each list by rank, unranked games apart by title', async () => {
    const deps = createTestDependencies(withAbandoned());
    const lists = await makeListGames(deps)();
    const ids = (games: readonly Game[]) => games.map((game) => game.id);
    expect(ids(lists.owned.ranked)).toEqual([testId(1), testId(2), testId(3)]);
    expect(ids(lists.owned.unranked)).toEqual([testId(22), testId(20)]);
    expect(ids(lists.wishlist.ranked)).toEqual([testId(11), testId(12)]);
    expect(ids(lists.wishlist.unranked)).toEqual([testId(21)]);
  });

  it('orders inconsistent ranks read from storage by rank, then title', async () => {
    const deps = createTestDependencies([
      storedGame(1, { title: 'Zelda', manualRank: rank(2) }),
      storedGame(2, { title: 'Celeste', manualRank: rank(2) }),
      storedGame(3, { title: 'Hades', manualRank: rank(1) }),
    ]);
    const lists = await makeListGames(deps)();
    expect(lists.owned.ranked.map((game) => game.title)).toEqual(['Hades', 'Celeste', 'Zelda']);
  });

  it('returns empty lists for an empty collection', async () => {
    expect(await makeListGames(createTestDependencies())()).toEqual({
      owned: { ranked: [], unranked: [] },
      wishlist: { ranked: [], unranked: [] },
    });
  });

  it('refuses corrupted data', async () => {
    await expect(makeListGames(createTestDependencies([corrupted()]))()).rejects.toThrow(/Corrupted game/);
  });
});
