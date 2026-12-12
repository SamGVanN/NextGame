/*
 * deleteGame use case tests
 */

import { describe, it, expect } from 'vitest';
import { makeDeleteGame } from '../../../application/use-cases/deleteGame.useCase';
import { makeMoveGame } from '../../../application/use-cases/moveGame.useCase';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { expectContiguous } from '../../helpers/expectContiguous';
import { collection, createTestDependencies, rankedIds, testId } from '../testDependencies';

describe('deleteGame', () => {
  it('deletes the game and renumbers its list only', async () => {
    const deps = createTestDependencies(collection());
    await makeDeleteGame(deps)({ gameId: testId(1) });
    const stored = deps.games.all();
    expect(await deps.games.findById(testId(1))).toBeNull();
    expect(rankedIds(stored, true)).toEqual([testId(2), testId(3)]);
    expect(stored.filter((game) => !game.owned)).toEqual(collection().filter((game) => !game.owned));
    expectContiguous(stored);
  });

  it('deletes a finished game without changing any rank', async () => {
    const deps = createTestDependencies(collection());
    await makeDeleteGame(deps)({ gameId: testId(20) });
    expect(deps.games.all()).toEqual(collection().filter((game) => game.id !== testId(20)));
  });

  it('refuses an unknown game or an invalid input, and deletes nothing', async () => {
    const deps = createTestDependencies(collection());
    const deleteGame = makeDeleteGame(deps);
    await expect(deleteGame({ gameId: testId(900) })).rejects.toThrow(NotFoundError);
    // `as`: invalid input on purpose
    await expect(deleteGame({} as { gameId: string })).rejects.toThrow(ValidationError);
    expect(deps.games.all()).toEqual(collection());
  });

  it('raises the renumbering error, and the next renumbering closes the gap', async () => {
    const deps = createTestDependencies(collection());
    deps.games.failNext('saveAll');
    await expect(makeDeleteGame(deps)({ gameId: testId(1) })).rejects.toThrow('Simulated saveAll failure');
    // Accepted in the PRD scope changes: the game is gone, its list keeps a gap (ranks 2 and 3)
    expect(deps.games.all().filter((game) => game.owned).map((game) => game.manualRank)).toEqual([2, 3, null]);

    await makeMoveGame(deps)({ gameId: testId(3), newRank: 1 });
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(3), testId(2)]);
    expectContiguous(deps.games.all());
  });
});
