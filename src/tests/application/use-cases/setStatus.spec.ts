/*
 * setStatus use case tests
 */

import { describe, it, expect } from 'vitest';
import { makeGetRanking } from '../../../application/use-cases/getRanking.useCase';
import { makeSetStatus } from '../../../application/use-cases/setStatus.useCase';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { expectContiguous } from '../../helpers/expectContiguous';
import { collection, createTestDependencies, rankedIds, testId } from '../testDependencies';

describe('setStatus', () => {
  it('takes a finished game out of the ranking, and puts it back at the end as to do', async () => {
    const deps = createTestDependencies(collection());
    const setStatus = makeSetStatus(deps);
    const getRanking = makeGetRanking(deps);

    const finished = await setStatus({ gameId: testId(1), status: 'finished' });
    expect(finished.manualRank).toBeNull();
    const ranking = await getRanking({ showFinished: false });
    expect(ranking.ranked.map((entry) => entry.game.id)).not.toContain(testId(1));
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(2), testId(3)]);
    expectContiguous(deps.games.all());

    const todo = await setStatus({ gameId: testId(1), status: 'todo' });
    expect(todo.manualRank).toBe(3);
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(2), testId(3), testId(1)]);
    expectContiguous(deps.games.all());
  });

  it('keeps the rank of a game that changes between rankable statuses', async () => {
    const deps = createTestDependencies(collection());
    const playing = await makeSetStatus(deps)({ gameId: testId(2), status: 'playing' });
    expect(playing).toMatchObject({ status: 'playing', manualRank: 2 });
    expectContiguous(deps.games.all());
  });

  it('abandons a wish-list game and renumbers the wish list', async () => {
    const deps = createTestDependencies(collection());
    await makeSetStatus(deps)({ gameId: testId(11), status: 'abandoned' });
    expect(rankedIds(deps.games.all(), false)).toEqual([testId(12)]);
    expectContiguous(deps.games.all());
  });

  it('refuses an unknown game or status, and changes nothing', async () => {
    const deps = createTestDependencies(collection());
    const setStatus = makeSetStatus(deps);
    await expect(setStatus({ gameId: testId(900), status: 'todo' })).rejects.toThrow(NotFoundError);
    // `as`: invalid input on purpose
    await expect(setStatus({ gameId: testId(1), status: 'done' } as never)).rejects.toThrow(ValidationError);
    expect(deps.games.all()).toEqual(collection());
  });

  it('changes nothing when the repository fails', async () => {
    const deps = createTestDependencies(collection());
    deps.games.failNext('saveAll');
    await expect(makeSetStatus(deps)({ gameId: testId(1), status: 'finished' })).rejects.toThrow('Simulated');
    expect(deps.games.all()).toEqual(collection());
  });
});
