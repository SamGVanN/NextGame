/*
 * setOwned use case tests
 */

import { describe, it, expect } from 'vitest';
import { makeSetOwned } from '../../../application/use-cases/setOwned.useCase';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { expectContiguous } from '../../helpers/expectContiguous';
import { SOURCE_STEAM } from '../../domain/gameFactory';
import { SOURCE_ARCHIVED, collection, createTestDependencies, rankedIds, testId } from '../testDependencies';

describe('setOwned', () => {
  it('moves an owned game to the end of the wish list and empties its source', async () => {
    const deps = createTestDependencies(collection());
    const moved = await makeSetOwned(deps)({ gameId: testId(1), owned: false });
    expect(moved).toMatchObject({ owned: false, manualRank: 3, sourceId: null });
    const stored = deps.games.all();
    expect(rankedIds(stored, true)).toEqual([testId(2), testId(3)]);
    expect(rankedIds(stored, false)).toEqual([testId(11), testId(12), testId(1)]);
    expectContiguous(stored);
  });

  it('moves a wish-list game to the top of the owned list', async () => {
    const deps = createTestDependencies(collection());
    const moved = await makeSetOwned(deps)({ gameId: testId(11), owned: true });
    expect(moved).toMatchObject({ owned: true, manualRank: 1, sourceId: null });
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(11), testId(1), testId(2), testId(3)]);
    expect(rankedIds(deps.games.all(), false)).toEqual([testId(12)]);
    expectContiguous(deps.games.all());
  });

  it('moves a finished game without giving it a rank', async () => {
    const deps = createTestDependencies(collection());
    const moved = await makeSetOwned(deps)({ gameId: testId(20), owned: false });
    expect(moved).toMatchObject({ owned: false, manualRank: null });
    expectContiguous(deps.games.all());
  });

  it('changes nothing when the possession is the same', async () => {
    const deps = createTestDependencies(collection());
    await makeSetOwned(deps)({ gameId: testId(1), owned: true });
    expect(deps.games.all()).toEqual(collection());
  });

  it('refuses an unknown game or an invalid input, and changes nothing', async () => {
    const deps = createTestDependencies(collection());
    const setOwned = makeSetOwned(deps);
    await expect(setOwned({ gameId: testId(900), owned: false })).rejects.toThrow(NotFoundError);
    // `as`: invalid input on purpose
    await expect(setOwned({ gameId: testId(1), owned: 'no' } as never)).rejects.toThrow(ValidationError);
    expect(deps.games.all()).toEqual(collection());
  });

  it('changes nothing when the repository fails', async () => {
    const deps = createTestDependencies(collection());
    deps.games.failNext('saveAll');
    await expect(makeSetOwned(deps)({ gameId: testId(1), owned: false })).rejects.toThrow('Simulated');
    expect(deps.games.all()).toEqual(collection());
  });
});

describe('setOwned with a source (« Got it »)', () => {
  it('gives a wish-list game its source as it becomes owned, in the same save', async () => {
    const deps = createTestDependencies(collection());
    const moved = await makeSetOwned(deps)({ gameId: testId(11), owned: true, sourceId: SOURCE_STEAM });
    expect(moved).toMatchObject({ owned: true, manualRank: 1, sourceId: SOURCE_STEAM });
    expect(deps.games.all().find((game) => game.id === testId(11))?.sourceId).toBe(SOURCE_STEAM);
  });

  it('refuses an archived source, or a source for a game that does not become owned, and saves nothing', async () => {
    const deps = createTestDependencies(collection());
    const setOwned = makeSetOwned(deps);
    await expect(setOwned({ gameId: testId(11), owned: true, sourceId: SOURCE_ARCHIVED })).rejects.toThrow(ValidationError);
    await expect(setOwned({ gameId: testId(1), owned: false, sourceId: SOURCE_STEAM })).rejects.toThrow(ValidationError);
    expect(deps.games.all()).toEqual(collection());
  });

  it('refuses a source that does not exist', async () => {
    const deps = createTestDependencies(collection());
    await expect(makeSetOwned(deps)({ gameId: testId(11), owned: true, sourceId: testId(99) })).rejects.toThrow(NotFoundError);
  });
});
