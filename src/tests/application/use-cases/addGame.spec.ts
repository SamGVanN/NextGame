/*
 * addGame use case tests
 */

import { describe, it, expect } from 'vitest';
import { makeAddGame, type AddGameInput } from '../../../application/use-cases/addGame.useCase';
import { DuplicateGameError } from '../../../domain/errors/DuplicateGameError';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { expectContiguous } from '../../helpers/expectContiguous';
import { GENRE_ACTION, GENRE_RPG, PLATFORM_PC, SOURCE_STEAM } from '../../domain/gameFactory';
import {
  BEFORE,
  GENRE_ARCHIVED,
  NOW,
  PLATFORM_ARCHIVED,
  SOURCE_ARCHIVED,
  collection,
  createTestDependencies,
  generatedId,
  rankedIds,
  testId,
} from '../testDependencies';

/** A valid new owned game to be overridden by each test */
function input(overrides: Partial<AddGameInput> = {}): AddGameInput {
  return { title: 'Hades', owned: true, platformId: PLATFORM_PC, status: 'todo', releaseState: 'released', ...overrides };
}

describe('addGame', () => {
  it('puts a new owned game at the end of the owned list', async () => {
    const deps = createTestDependencies(collection());
    const added = await makeAddGame(deps)(input());
    expect(added).toMatchObject({ id: generatedId(1), title: 'Hades', manualRank: 4, createdAt: NOW, updatedAt: NOW });
    const stored = deps.games.all();
    expect(rankedIds(stored, true)).toEqual([testId(1), testId(2), testId(3), generatedId(1)]);
    expectContiguous(stored);
  });

  it('puts a new wish-list game at the top of the wish list, the others one rank lower', async () => {
    const deps = createTestDependencies(collection());
    const added = await makeAddGame(deps)(input({ owned: false }));
    expect(added.manualRank).toBe(1);
    expect(rankedIds(deps.games.all(), false)).toEqual([generatedId(1), testId(11), testId(12)]);
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(1), testId(2), testId(3)]);
    expectContiguous(deps.games.all());
  });

  it('adds a game without platform: the platform may wait', async () => {
    const deps = createTestDependencies(collection());
    const { platformId: _left, ...withoutPlatform } = input();
    expect((await makeAddGame(deps)(withoutPlatform)).platformId).toBeNull();
    expect((await makeAddGame(deps)(input({ title: 'Celeste', platformId: null }))).platformId).toBeNull();
  });

  it('ranks the first game of an empty collection first', async () => {
    const deps = createTestDependencies();
    expect((await makeAddGame(deps)(input())).manualRank).toBe(1);
  });

  it('adds a finished game without rank and leaves the other games untouched', async () => {
    const deps = createTestDependencies(collection());
    const added = await makeAddGame(deps)(input({ status: 'finished' }));
    expect(added.manualRank).toBeNull();
    const others = deps.games.all().filter((game) => game.id !== added.id);
    expect(others).toEqual(collection());
    expect(others.every((game) => game.updatedAt.getTime() === BEFORE.getTime())).toBe(true);
    expectContiguous(deps.games.all());
  });

  it('stores every descriptive field, zero values included', async () => {
    const deps = createTestDependencies();
    const added = await makeAddGame(deps)(
      input({
        title: '  Elden Ring  ',
        sourceId: SOURCE_STEAM,
        genreIds: [GENRE_RPG, GENRE_ACTION],
        gameModes: ['solo', 'coop'],
        releaseState: 'early_access',
        metascore: 0,
        hltbMain: 0,
        hltbMainExtra: 3000,
        hltbCompletionist: 6000,
        rating: 9.5,
        timePlayed: 120,
        notes: 'Souls',
        coverUrl: 'https://example.com/cover.jpg',
        releaseDate: '2022-02-25',
        rawgId: 326243,
        igdbId: 119133,
      })
    );
    expect(added).toMatchObject({
      title: 'Elden Ring',
      sourceId: SOURCE_STEAM,
      genreIds: [GENRE_RPG, GENRE_ACTION],
      gameModes: ['solo', 'coop'],
      metascore: 0,
      hltbMain: 0,
      rating: 9.5,
      releaseDate: '2022-02-25',
      rawgId: 326243,
    });
    expect(await deps.games.findById(added.id)).toEqual(added);
  });

  it.each([
    { name: 'a title that is not a string', overrides: { title: 3 } },
    { name: 'an empty title', overrides: { title: '  ' } },
    { name: 'a Metascore above 100', overrides: { metascore: 101 } },
    { name: 'a rating that is not a multiple of 0.5', overrides: { rating: 7.3 } },
    { name: 'a duplicate genre', overrides: { genreIds: [GENRE_RPG, GENRE_RPG] } },
    { name: 'a source on a wish-list game', overrides: { owned: false, sourceId: SOURCE_STEAM } },
    { name: 'an unknown status', overrides: { status: 'done' } },
    { name: 'an archived platform', overrides: { platformId: PLATFORM_ARCHIVED } },
    { name: 'an archived source', overrides: { sourceId: SOURCE_ARCHIVED } },
    { name: 'an archived genre', overrides: { genreIds: [GENRE_RPG, GENRE_ARCHIVED] } },
  ])('refuses $name and saves nothing', async ({ overrides }) => {
    const deps = createTestDependencies(collection());
    // `as`: invalid values on purpose, as the interface could send them
    const adding = makeAddGame(deps)(input(overrides as Partial<AddGameInput>));
    await expect(adding).rejects.toThrow(ValidationError);
    expect(deps.games.all()).toEqual(collection());
  });

  it.each([
    { name: 'its exact title', title: 'Game 2' },
    { name: 'its title in another case, with punctuation', title: '  GAME-2! ' },
    { name: 'the title of a wish-list game', title: 'game 11' },
    { name: 'the title of a finished game', title: 'Game 20' },
  ])('refuses a game already in the library under $name, and saves nothing', async ({ title }) => {
    const deps = createTestDependencies(collection());
    const adding = makeAddGame(deps)(input({ title }));
    await expect(adding).rejects.toThrow(DuplicateGameError);
    await expect(makeAddGame(deps)(input({ title }))).rejects.toThrow(ValidationError);
    expect(deps.games.all()).toEqual(collection());
  });

  it('names the game already there', async () => {
    const deps = createTestDependencies(collection());
    await expect(makeAddGame(deps)(input({ title: 'game 11' }))).rejects.toMatchObject({ existingTitle: 'Game 11' });
  });

  it.each([
    { by: 'rawgId', overrides: { title: 'Another title', rawgId: 3328 }, existing: 'Game 2' },
    { by: 'igdbId', overrides: { title: 'Another title', igdbId: 1942 }, existing: 'Game 12' },
  ])('refuses a game whose $by is the one of a game already there, and saves nothing', async ({ by, overrides, existing }) => {
    const games = collection().map((game) =>
      game.id === testId(2) ? { ...game, rawgId: 3328 } : game.id === testId(12) ? { ...game, igdbId: 1942 } : game
    );
    const deps = createTestDependencies(games);
    await expect(makeAddGame(deps)(input(overrides))).rejects.toMatchObject({ name: 'DuplicateGameError', by, existingTitle: existing });
    expect(deps.games.all()).toEqual(games);
  });

  it('accepts a game without ids next to other games without ids', async () => {
    const deps = createTestDependencies(collection());
    expect((await makeAddGame(deps)(input({ rawgId: null, igdbId: null }))).rawgId).toBeNull();
  });

  it('accepts a title that only contains the one of a game already there', async () => {
    const deps = createTestDependencies(collection());
    expect((await makeAddGame(deps)(input({ title: 'Game 2 Remastered' }))).title).toBe('Game 2 Remastered');
  });

  it('tells how to use an archived entry', async () => {
    const deps = createTestDependencies();
    await expect(makeAddGame(deps)(input({ platformId: PLATFORM_ARCHIVED }))).rejects.toThrow(
      'Platform "Dreamcast" is archived: choose another one, or unarchive it in the settings'
    );
  });

  it.each([
    { name: 'platform', overrides: { platformId: testId(900) } },
    { name: 'source', overrides: { sourceId: testId(900) } },
    { name: 'genre', overrides: { genreIds: [testId(900)] } },
  ])('refuses an unknown $name and saves nothing', async ({ overrides }) => {
    const deps = createTestDependencies(collection());
    await expect(makeAddGame(deps)(input(overrides))).rejects.toThrow(NotFoundError);
    expect(deps.games.all()).toEqual(collection());
  });

  it('saves nothing when the repository fails', async () => {
    const deps = createTestDependencies(collection());
    deps.games.failNext('saveAll');
    await expect(makeAddGame(deps)(input())).rejects.toThrow('Simulated saveAll failure');
    expect(deps.games.all()).toEqual(collection());
  });
});
