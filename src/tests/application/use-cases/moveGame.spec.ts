/*
 * moveGame use case tests
 */

import { describe, it, expect } from 'vitest';
import { makeMoveGame } from '../../../application/use-cases/moveGame.useCase';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { expectContiguous } from '../../helpers/expectContiguous';
import { BEFORE, NOW, collection, createTestDependencies, rankedIds, testId } from '../testDependencies';

describe('moveGame', () => {
  it('moves a game up and shifts the games in between', async () => {
    const deps = createTestDependencies(collection());
    await makeMoveGame(deps)({ gameId: testId(3), newRank: 1 });
    const stored = deps.games.all();
    expect(rankedIds(stored, true)).toEqual([testId(3), testId(1), testId(2)]);
    expectContiguous(stored);
    expect(stored.find((game) => game.id === testId(3))?.updatedAt).toEqual(NOW);
  });

  it('moves a wish-list game down without touching the owned list', async () => {
    const deps = createTestDependencies(collection());
    await makeMoveGame(deps)({ gameId: testId(11), newRank: 2 });
    const stored = deps.games.all();
    expect(rankedIds(stored, false)).toEqual([testId(12), testId(11)]);
    expect(stored.filter((game) => game.owned)).toEqual(collection().filter((game) => game.owned));
    expectContiguous(stored);
  });

  it('changes nothing when the game keeps its rank', async () => {
    const deps = createTestDependencies(collection());
    await makeMoveGame(deps)({ gameId: testId(2), newRank: 2 });
    expect(deps.games.all().every((game) => game.updatedAt.getTime() === BEFORE.getTime())).toBe(true);
  });

  it.each([
    { name: 'a rank of 0', gameId: testId(1), newRank: 0 },
    { name: 'a decimal rank', gameId: testId(1), newRank: 1.5 },
    { name: 'a rank outside the list', gameId: testId(1), newRank: 4 },
    { name: 'a finished game', gameId: testId(20), newRank: 1 },
  ])('refuses $name and changes nothing', async ({ gameId, newRank }) => {
    const deps = createTestDependencies(collection());
    await expect(makeMoveGame(deps)({ gameId, newRank })).rejects.toThrow(ValidationError);
    expect(deps.games.all()).toEqual(collection());
  });

  it('refuses an unknown game', async () => {
    const deps = createTestDependencies(collection());
    await expect(makeMoveGame(deps)({ gameId: testId(900), newRank: 1 })).rejects.toThrow(NotFoundError);
  });

  it('changes nothing when the repository fails', async () => {
    const deps = createTestDependencies(collection());
    deps.games.failNext('saveAll');
    await expect(makeMoveGame(deps)({ gameId: testId(3), newRank: 1 })).rejects.toThrow('Simulated saveAll failure');
    expect(deps.games.all()).toEqual(collection());
  });
});
