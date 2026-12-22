/*
 * updateGame use case tests
 */

import { describe, it, expect } from 'vitest';
import { makeUpdateGame, type UpdateGameInput } from '../../../application/use-cases/updateGame.useCase';
import { DuplicateGameError } from '../../../domain/errors/DuplicateGameError';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { GENRE_ACTION, GENRE_RPG, PLATFORM_PC, SOURCE_STEAM, rank } from '../../domain/gameFactory';
import {
  BEFORE,
  GENRE_ARCHIVED,
  NOW,
  PLATFORM_ARCHIVED,
  PLATFORM_SWITCH,
  SOURCE_ARCHIVED,
  collection,
  createTestDependencies,
  storedGame,
  testId,
} from '../testDependencies';

describe('updateGame', () => {
  it('changes only the given fields and keeps rank, possession and status', async () => {
    const deps = createTestDependencies(collection());
    const before = await deps.games.findById(testId(2));
    const updated = await makeUpdateGame(deps)({
      gameId: testId(2),
      changes: { title: 'Hollow Knight', metascore: 87, platformId: PLATFORM_SWITCH, genreIds: [GENRE_ACTION] },
    });
    expect(updated).toEqual({
      ...before,
      title: 'Hollow Knight',
      metascore: 87,
      platformId: PLATFORM_SWITCH,
      genreIds: [GENRE_ACTION],
      createdAt: BEFORE,
      updatedAt: NOW,
    });
    expect(await deps.games.findById(testId(2))).toEqual(updated);
    expect(deps.games.all().filter((game) => game.id !== testId(2))).toEqual(
      collection().filter((game) => game.id !== testId(2))
    );
  });

  it('clears a field set to null', async () => {
    const deps = createTestDependencies([storedGame(1, { metascore: createMetascore(90), sourceId: SOURCE_STEAM })]);
    const updated = await makeUpdateGame(deps)({ gameId: testId(1), changes: { metascore: null, sourceId: null } });
    expect(updated.metascore).toBeNull();
    expect(updated.sourceId).toBeNull();
  });

  it('keeps the archived entries the game already uses', async () => {
    const deps = createTestDependencies([
      storedGame(1, { platformId: PLATFORM_ARCHIVED, sourceId: SOURCE_ARCHIVED, genreIds: [GENRE_ARCHIVED] }),
    ]);
    const updated = await makeUpdateGame(deps)({
      gameId: testId(1),
      changes: { platformId: PLATFORM_ARCHIVED, sourceId: SOURCE_ARCHIVED, genreIds: [GENRE_ARCHIVED, GENRE_RPG] },
    });
    expect(updated).toMatchObject({ platformId: PLATFORM_ARCHIVED, genreIds: [GENRE_ARCHIVED, GENRE_RPG] });
  });

  it.each([
    { name: 'an archived platform', changes: { platformId: PLATFORM_ARCHIVED } },
    { name: 'an archived source', changes: { sourceId: SOURCE_ARCHIVED } },
    { name: 'an archived genre', changes: { genreIds: [GENRE_ARCHIVED] } },
    { name: 'a source on a wish-list game', changes: { sourceId: SOURCE_STEAM }, gameId: testId(11) },
    { name: 'an empty title', changes: { title: '' } },
    { name: 'an impossible release date', changes: { releaseDate: '2025-02-30' } },
    { name: 'a negative duration', changes: { hltbMain: -1 } },
    { name: 'a change of status', changes: { status: 'finished' } },
  ])('refuses $name and saves nothing', async ({ changes, gameId = testId(1) }) => {
    const deps = createTestDependencies(collection());
    // `as`: invalid values on purpose, as the interface could send them
    const updating = makeUpdateGame(deps)({ gameId, changes } as UpdateGameInput);
    await expect(updating).rejects.toThrow(ValidationError);
    expect(deps.games.all()).toEqual(collection());
  });

  it('refuses the title of another game of the library, in either list, and saves nothing', async () => {
    const deps = createTestDependencies(collection());
    const update = makeUpdateGame(deps);
    await expect(update({ gameId: testId(1), changes: { title: 'game 2' } })).rejects.toThrow(DuplicateGameError);
    await expect(update({ gameId: testId(1), changes: { title: 'GAME 11' } })).rejects.toMatchObject({
      existingTitle: 'Game 11',
    });
    expect(deps.games.all()).toEqual(collection());
  });

  it('lets a game keep its own title, written another way', async () => {
    const deps = createTestDependencies(collection());
    const updated = await makeUpdateGame(deps)({ gameId: testId(1), changes: { title: 'GAME 1' } });
    expect(updated.title).toBe('GAME 1');
  });

  it('still updates two games stored with the same title before the rule, as long as the title stays', async () => {
    const twins = [storedGame(1, { title: 'Hades' }), storedGame(2, { title: 'hades', manualRank: rank(2) })];
    const deps = createTestDependencies(twins);
    const updated = await makeUpdateGame(deps)({ gameId: testId(2), changes: { metascore: 93 } });
    expect(updated).toMatchObject({ title: 'hades', metascore: 93 });
  });

  it.each([
    { by: 'rawgId', changes: { rawgId: 3328 } },
    { by: 'igdbId', changes: { igdbId: 1942 } },
  ])('refuses the $by of another game, and saves nothing', async ({ by, changes }) => {
    const games = [storedGame(1, { rawgId: 3328, igdbId: 1942 }), storedGame(2, { manualRank: rank(2) })];
    const deps = createTestDependencies(games);
    await expect(makeUpdateGame(deps)({ gameId: testId(2), changes })).rejects.toMatchObject({ by, existingTitle: 'Game 1' });
    expect(deps.games.all()).toEqual(games);
  });

  it('lets a game keep its own ids, and clear them', async () => {
    const deps = createTestDependencies([storedGame(1, { rawgId: 3328, igdbId: 1942 })]);
    const update = makeUpdateGame(deps);
    expect(await update({ gameId: testId(1), changes: { rawgId: 3328, notes: 'Same' } })).toMatchObject({ rawgId: 3328 });
    expect(await update({ gameId: testId(1), changes: { rawgId: null, igdbId: null } })).toMatchObject({ rawgId: null, igdbId: null });
  });

  it('still updates two games stored with the same RAWG id before the rule, as long as the id stays', async () => {
    const twins = [storedGame(1, { rawgId: 3328 }), storedGame(2, { manualRank: rank(2), rawgId: 3328 })];
    const deps = createTestDependencies(twins);
    expect(await makeUpdateGame(deps)({ gameId: testId(2), changes: { title: 'Witcher 3' } })).toMatchObject({ title: 'Witcher 3' });
  });

  it('refuses an unknown game or genre', async () => {
    const deps = createTestDependencies(collection());
    const update = makeUpdateGame(deps);
    await expect(update({ gameId: testId(900), changes: { title: 'X' } })).rejects.toThrow(NotFoundError);
    await expect(update({ gameId: testId(1), changes: { genreIds: [testId(900)] } })).rejects.toThrow(
      NotFoundError
    );
    expect(deps.games.all()).toEqual(collection());
  });

  it('lets the repository error through', async () => {
    const deps = createTestDependencies(collection());
    deps.games.failNext('save');
    const updating = makeUpdateGame(deps)({ gameId: testId(1), changes: { platformId: PLATFORM_PC } });
    await expect(updating).rejects.toThrow('Simulated save failure');
    expect(deps.games.all()).toEqual(collection());
  });
});
