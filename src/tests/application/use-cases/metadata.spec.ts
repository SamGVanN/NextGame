/*
 * Metadata use cases: searchMetadata (RAWG), searchIgdbMetadata (IGDB), applyMetadata,
 * testProviderConnection
 */

import { describe, it, expect } from 'vitest';
import { createUseCases } from '../../../application/createUseCases';
import { ProviderError, PROVIDER_ERROR_KINDS } from '../../../application/errors/ProviderError';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import type { MetadataCandidate } from '../../../domain/types/MetadataCandidate';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { createMinutes } from '../../../domain/value-objects/Minutes';
import { FakeMetadataProvider } from '../../fakes/FakeMetadataProvider';
import { rank } from '../../domain/gameFactory';
import { BEFORE, NOW, createTestDependencies, storedGame, testId } from '../testDependencies';

const RAWG_CANDIDATE: MetadataCandidate = {
  provider: 'rawg',
  externalId: 9767,
  title: 'Hollow Knight',
  metascore: createMetascore(87),
  coverUrl: null,
  bannerUrl: 'https://media.rawg.io/hollow-knight.jpg',
  releaseDate: '2017-02-24',
  releaseState: null,
  platformNames: ['PC'],
};

const IGDB_CANDIDATE: MetadataCandidate = {
  provider: 'igdb',
  externalId: 14593,
  title: 'Hollow Knight',
  metascore: null,
  coverUrl: 'https://images.igdb.com/co1rgi.jpg',
  bannerUrl: 'https://images.igdb.com/ar5l8.jpg',
  releaseDate: '2017-02-24',
  releaseState: null,
  platformNames: ['PC (Microsoft Windows)'],
};

const GAME_ID = testId(1);

/** Use cases on a game with its fields filled by hand, the RAWG and IGDB ids empty */
function withFilledGame() {
  const deps = createTestDependencies([
    storedGame(1, {
      metascore: createMetascore(80),
      coverUrl: 'my-cover.jpg',
      bannerUrl: 'my-banner.jpg',
      releaseDate: '2017-03-01',
      releaseState: 'early_access',
      hltbMain: createMinutes(1500),
      notes: 'Mine',
    }),
  ]);
  return { deps, useCases: createUseCases(deps) };
}

describe('searchMetadata', () => {
  it('searches RAWG only, with the trimmed title', async () => {
    const deps = createTestDependencies();
    deps.rawg = new FakeMetadataProvider('rawg', [RAWG_CANDIDATE]);

    expect(await createUseCases(deps).searchMetadata({ title: '  Hollow Knight ' })).toEqual({
      candidates: [RAWG_CANDIDATE],
      match: RAWG_CANDIDATE,
    });
    expect(deps.rawg.searches).toEqual(['Hollow Knight']);
    expect(deps.igdb.searches).toEqual([]);
  });

  it('picks the only candidate with exactly the typed title, among several results', async () => {
    const deps = createTestDependencies();
    const silksong = { ...RAWG_CANDIDATE, externalId: 292844, title: 'Hollow Knight: Silksong' };
    deps.rawg = new FakeMetadataProvider('rawg', [silksong, RAWG_CANDIDATE]);

    const result = await createUseCases(deps).searchMetadata({ title: 'hollow knight' });

    expect(result.candidates).toEqual([silksong, RAWG_CANDIDATE]);
    expect(result.match).toEqual(RAWG_CANDIDATE);
  });

  it.each([
    ['no candidate has the typed title', ['Hollow Knight: Silksong', 'Hollow Knight-Scene Design']],
    ['several candidates have it', ['DOOM', 'DOOM', 'DOOM Eternal']],
  ])('lets the user choose when %s', async (_case, titles) => {
    const deps = createTestDependencies();
    deps.rawg = new FakeMetadataProvider(
      'rawg',
      titles.map((title, index) => ({ ...RAWG_CANDIDATE, externalId: index + 1, title }))
    );

    const result = await createUseCases(deps).searchMetadata({ title: titles[0] === 'DOOM' ? 'Doom' : 'Hollow Knight' });

    expect(result.candidates).toHaveLength(titles.length);
    expect(result.match).toBeNull();
  });

  it('returns no candidate and no match when the API knows no such game', async () => {
    expect(await createUseCases(createTestDependencies()).searchMetadata({ title: 'qxzv' })).toEqual({
      candidates: [],
      match: null,
    });
  });

  it('refuses an empty title without searching', async () => {
    const deps = createTestDependencies();
    await expect(createUseCases(deps).searchMetadata({ title: '   ' })).rejects.toThrow(ValidationError);
    expect(deps.rawg.searches).toEqual([]);
  });

  it('passes on the error that says what to configure when RAWG has no key', async () => {
    const deps = createTestDependencies();
    const notConfigured = new ProviderError('rawg', 'not_configured', 'No RAWG API key: … enter it in Settings');
    deps.rawg.failNext(notConfigured);

    await expect(createUseCases(deps).searchMetadata({ title: 'Hollow Knight' })).rejects.toBe(notConfigured);
  });
});

describe('searchIgdbMetadata', () => {
  it('searches IGDB only', async () => {
    const deps = createTestDependencies();
    deps.igdb = new FakeMetadataProvider('igdb', [IGDB_CANDIDATE]);

    expect(await createUseCases(deps).searchIgdbMetadata({ title: 'Hollow Knight' })).toEqual({
      candidates: [IGDB_CANDIDATE],
      match: IGDB_CANDIDATE,
    });
    expect(deps.igdb.searches).toEqual(['Hollow Knight']);
    expect(deps.rawg.searches).toEqual([]);
  });
});

describe('applyMetadata', () => {
  it('never changes a filled field that is not ticked: only the empty ones are filled', async () => {
    const { deps, useCases } = withFilledGame();
    const before = (await deps.games.findById(GAME_ID))!;

    const updated = await useCases.applyMetadata({
      gameId: GAME_ID,
      candidate: { ...RAWG_CANDIDATE, releaseState: 'tba' },
      replace: [],
    });

    expect(updated).toEqual({ ...before, rawgId: 9767, updatedAt: NOW });
    expect(await deps.games.findById(GAME_ID)).toEqual(updated);
  });

  it('replaces the filled fields that are ticked, and those only', async () => {
    const { deps, useCases } = withFilledGame();
    const before = (await deps.games.findById(GAME_ID))!;

    const updated = await useCases.applyMetadata({
      gameId: GAME_ID,
      candidate: { ...RAWG_CANDIDATE, releaseState: 'tba' },
      replace: ['metascore', 'releaseState'],
    });

    expect(updated).toEqual({ ...before, metascore: 87, releaseState: 'tba', rawgId: 9767, updatedAt: NOW });
  });

  it('fills an empty game, then lets IGDB complete it without touching what RAWG filled', async () => {
    const deps = createTestDependencies([storedGame(1)]);
    const useCases = createUseCases(deps);

    await useCases.applyMetadata({ gameId: GAME_ID, candidate: { ...RAWG_CANDIDATE, coverUrl: null }, replace: [] });
    const completed = await useCases.applyMetadata({ gameId: GAME_ID, candidate: IGDB_CANDIDATE, replace: [] });

    expect(completed).toMatchObject({
      metascore: 87,
      coverUrl: 'https://images.igdb.com/co1rgi.jpg',
      releaseDate: '2017-02-24',
      rawgId: 9767,
      igdbId: 14593,
      title: 'Game 1',
    });
  });

  it('saves nothing when no field changes', async () => {
    const deps = createTestDependencies([storedGame(1, { rawgId: 9767, metascore: createMetascore(80) })]);
    const before = (await deps.games.findById(GAME_ID))!;
    deps.games.failNext('save');

    const result = await createUseCases(deps).applyMetadata({
      gameId: GAME_ID,
      candidate: { ...RAWG_CANDIDATE, bannerUrl: null, releaseDate: null },
      replace: [],
    });

    expect(result).toEqual(before);
    expect(result.updatedAt).toEqual(BEFORE);
  });

  it.each([
    { by: 'rawgId', candidate: RAWG_CANDIDATE, other: { rawgId: 9767 } },
    { by: 'igdbId', candidate: IGDB_CANDIDATE, other: { igdbId: 14593 } },
  ])('refuses a candidate whose $by is the one of another game, without changing the game', async ({ by, candidate, other }) => {
    const deps = createTestDependencies([storedGame(1), storedGame(2, { title: 'Hollow Knight', manualRank: rank(2), ...other })]);
    const before = deps.games.all();
    await expect(createUseCases(deps).applyMetadata({ gameId: GAME_ID, candidate, replace: [] })).rejects.toMatchObject({
      name: 'DuplicateGameError',
      by,
      existingTitle: 'Hollow Knight',
    });
    expect(deps.games.all()).toEqual(before);
  });

  it('applies again a candidate whose id the game already has', async () => {
    const deps = createTestDependencies([storedGame(1, { rawgId: 9767 })]);
    const updated = await createUseCases(deps).applyMetadata({ gameId: GAME_ID, candidate: RAWG_CANDIDATE, replace: [] });
    expect(updated).toMatchObject({ rawgId: 9767, metascore: 87 });
  });

  it('refuses an unknown game', async () => {
    const deps = createTestDependencies();
    await expect(
      createUseCases(deps).applyMetadata({ gameId: testId(99), candidate: RAWG_CANDIDATE, replace: [] })
    ).rejects.toThrow(NotFoundError);
  });

  it.each([
    ['a Metascore out of range', { metascore: 120 }],
    ['an impossible date', { releaseDate: '2017-02-30' }],
    ['an external id below 1', { externalId: 0 }],
  ])('refuses a candidate with %s, without changing the game', async (_case, change) => {
    const deps = createTestDependencies([storedGame(1)]);
    const before = (await deps.games.findById(GAME_ID))!;

    await expect(
      createUseCases(deps).applyMetadata({ gameId: GAME_ID, candidate: { ...RAWG_CANDIDATE, ...change }, replace: [] })
    ).rejects.toThrow(ValidationError);
    expect(await deps.games.findById(GAME_ID)).toEqual(before);
  });

  it.each([
    ['a field that metadata does not fill', { replace: ['hltbMain'] }],
    ['the title', { replace: ['title'] }],
    ['an unknown provider', { candidate: { ...RAWG_CANDIDATE, provider: 'steam' } }],
  ])('refuses to replace %s', async (_case, change) => {
    const { useCases } = withFilledGame();
    await expect(
      useCases.applyMetadata({ gameId: GAME_ID, candidate: RAWG_CANDIDATE, replace: [], ...change } as never)
    ).rejects.toThrow(ValidationError);
  });

  it('leaves the game unchanged when saving fails', async () => {
    const { deps, useCases } = withFilledGame();
    const before = (await deps.games.findById(GAME_ID))!;
    deps.games.failNext('save');

    await expect(useCases.applyMetadata({ gameId: GAME_ID, candidate: RAWG_CANDIDATE, replace: [] })).rejects.toThrow();
    expect(await deps.games.findById(GAME_ID)).toEqual(before);
  });
});

describe('testProviderConnection', () => {
  it('is ok when a search succeeds, on the API asked for', async () => {
    const deps = createTestDependencies();
    const useCases = createUseCases(deps);

    expect(await useCases.testProviderConnection({ provider: 'igdb' })).toEqual({ status: 'ok', message: null });
    expect(deps.igdb.searches).toHaveLength(1);
    expect(deps.rawg.searches).toEqual([]);
  });

  it.each(PROVIDER_ERROR_KINDS)('reports %s with the message of the API', async (kind) => {
    const deps = createTestDependencies();
    deps.rawg.failNext(new ProviderError('rawg', kind, `RAWG: ${kind}`));

    expect(await createUseCases(deps).testProviderConnection({ provider: 'rawg' })).toEqual({
      status: kind,
      message: `RAWG: ${kind}`,
    });
  });

  it('lets any other error through: a bug is never turned into a status', async () => {
    const deps = createTestDependencies();
    deps.rawg.failNext(new TypeError('bug'));
    await expect(createUseCases(deps).testProviderConnection({ provider: 'rawg' })).rejects.toThrow(TypeError);
  });

  it('refuses an API it cannot test', async () => {
    const deps = createTestDependencies();
    await expect(createUseCases(deps).testProviderConnection({ provider: 'hltb' } as never)).rejects.toThrow(ValidationError);
  });
});
