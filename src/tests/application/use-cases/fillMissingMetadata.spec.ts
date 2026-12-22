/*
 * fillMissingMetadata tests: empty fields filled from the result that designates the game, the
 * other games handed back with their results or the reason they were skipped, an automatic
 * backup first, the failures that stop the filling or concern one game only, and the results that
 * are another game of the library, never applied
 */

import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { makeFillMissingMetadata } from '../../../application/use-cases/fillMissingMetadata.useCase';
import type { Game } from '../../../domain/entities/Game';
import type { MetadataCandidate } from '../../../domain/types/MetadataCandidate';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { BEFORE, NOW, createTestDependencies, storedGame, testId } from '../testDependencies';

/**
 * A search result
 * @param externalId Its id on the API
 * @param title Its title
 * @param overrides Other values
 */
function result(externalId: number, title: string, overrides: Partial<MetadataCandidate> = {}): MetadataCandidate {
  return {
    provider: 'rawg',
    externalId,
    title,
    metascore: createMetascore(87),
    coverUrl: null,
    bannerUrl: `https://media.rawg.io/${externalId}.jpg`,
    releaseDate: '2017-02-24',
    releaseState: null,
    platformNames: ['PC'],
    ...overrides,
  };
}

/** Results offered to the user, none taken by another game */
const free = (candidates: MetadataCandidate[]) => candidates.map((candidate) => ({ candidate, takenBy: null }));

/** A complete game for RAWG: nothing to search */
const COMPLETE_FOR_RAWG = {
  metascore: createMetascore(90),
  bannerUrl: 'mine.jpg',
  releaseDate: '2010-01-01',
  rawgId: 5,
} as const;

/**
 * The use case on the given games, without pauses between searches
 * @param games The stored games
 */
function setUp(...games: Game[]) {
  const deps = createTestDependencies(games);
  let pauses = 0;
  const fill = makeFillMissingMetadata(deps, async () => {
    pauses++;
  });
  return { deps, fill, pauses: () => pauses };
}

describe('fillMissingMetadata', () => {
  it('fills only the empty fields from the only result with the exact title, and never replaces one', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'Hollow Knight', metascore: createMetascore(70) }));
    deps.rawg.willAnswer([result(2, 'Hollow Knight: Silksong'), result(9767, 'Hollow Knight')]);

    const report = await fill({ provider: 'rawg' });

    const game = await deps.games.findById(testId(1));
    expect(game).toMatchObject({
      metascore: 70,
      bannerUrl: 'https://media.rawg.io/9767.jpg',
      releaseDate: '2017-02-24',
      rawgId: 9767,
      igdbId: null,
      title: 'Hollow Knight',
      updatedAt: NOW,
    });
    expect(report.filled).toEqual([
      { gameId: testId(1), title: 'Hollow Knight', fields: ['bannerUrl', 'releaseDate', 'rawgId'] },
    ]);
    expect(report).toMatchObject({ provider: 'rawg', total: 1, unchanged: 0, toChoose: [], skipped: [], failed: [] });
    expect(report).toMatchObject({ stopped: false, error: null });
  });

  it('searches only the games with a field this API can fill, in title order, and only on this API', async () => {
    const { deps, fill } = setUp(
      storedGame(1, { title: 'Zelda' }),
      storedGame(2, { title: 'Complete', ...COMPLETE_FOR_RAWG }),
      storedGame(3, { title: 'Abzû', owned: false }),
      storedGame(4, { title: 'No cover on RAWG', ...COMPLETE_FOR_RAWG, coverUrl: null })
    );

    const report = await fill({ provider: 'rawg' });

    expect(deps.rawg.searches).toEqual(['Abzû', 'Zelda']);
    expect(deps.igdb.searches).toEqual([]);
    expect(report.total).toBe(2);
  });

  it('uses the id the game already has, then counts it unchanged when nothing is new', async () => {
    const { deps, fill } = setUp(
      storedGame(1, { title: 'DOOM', rawgId: 2 }),
      storedGame(2, { title: 'Hades', ...COMPLETE_FOR_RAWG, metascore: null, rawgId: 7 })
    );
    deps.rawg.willAnswerFor('DOOM', [result(1, 'DOOM'), result(2, 'DOOM', { releaseDate: '2016-05-13' })]);
    deps.rawg.willAnswerFor('Hades', [result(7, 'Hades', { metascore: null })]);

    const report = await fill({ provider: 'rawg' });

    expect((await deps.games.findById(testId(1)))?.releaseDate).toBe('2016-05-13');
    expect(report.filled.map((game) => game.title)).toEqual(['DOOM']);
    expect(report.unchanged).toBe(1);
    expect((await deps.games.findById(testId(2)))?.updatedAt).toEqual(BEFORE);
  });

  it('settles several exact titles by the release year of the game', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'DOOM', releaseDate: '2016-01-01' }));
    deps.rawg.willAnswer([result(1, 'DOOM', { releaseDate: '1993-12-10' }), result(2, 'DOOM', { releaseDate: '2016-05-13' })]);

    const report = await fill({ provider: 'rawg' });

    expect(report.filled).toEqual([{ gameId: testId(1), title: 'DOOM', fields: ['metascore', 'bannerUrl', 'rawgId'] }]);
    expect((await deps.games.findById(testId(1)))?.releaseDate).toBe('2016-01-01');
  });

  it('hands back the games to choose with their results, and the skipped ones with their reason', async () => {
    const { deps, fill } = setUp(
      storedGame(1, { title: 'DOOM' }),
      storedGame(2, { title: 'Nothing like it' }),
      storedGame(3, { title: 'Known id', rawgId: 99 }),
      storedGame(4, { title: 'witcher 3' })
    );
    const doom = [result(1, 'DOOM'), result(2, 'DOOM')];
    const witcher = [result(3328, 'The Witcher 3: Wild Hunt')];
    deps.rawg.willAnswerFor('DOOM', doom);
    deps.rawg.willAnswerFor('Known id', [result(1, 'Known id')]);
    deps.rawg.willAnswerFor('witcher 3', witcher);

    const report = await fill({ provider: 'rawg' });

    expect(report.toChoose).toEqual([
      { gameId: testId(1), title: 'DOOM', candidates: free(doom) },
      { gameId: testId(4), title: 'witcher 3', candidates: free(witcher) },
    ]);
    expect(report.skipped).toEqual([
      { gameId: testId(3), title: 'Known id', reason: 'id_not_found', existingTitle: null },
      { gameId: testId(2), title: 'Nothing like it', reason: 'no_result', existingTitle: null },
    ]);
    expect(report.filled).toEqual([]);
    expect((await deps.games.findAll()).every((game) => game.updatedAt.getTime() === BEFORE.getTime())).toBe(true);
  });

  it('fills from IGDB the cover, the banner, the date and the IGDB id', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'Hollow Knight', ...COMPLETE_FOR_RAWG }));
    deps.igdb.willAnswer([
      result(14593, 'Hollow Knight', { provider: 'igdb', metascore: null, coverUrl: 'https://images.igdb.com/c.jpg' }),
    ]);

    const report = await fill({ provider: 'igdb' });

    expect(report.filled[0]?.fields).toEqual(['coverUrl', 'igdbId']);
    expect(await deps.games.findById(testId(1))).toMatchObject({
      coverUrl: 'https://images.igdb.com/c.jpg',
      bannerUrl: 'mine.jpg',
      igdbId: 14593,
      rawgId: 5,
    });
  });

  it('makes an automatic backup of the library before any change', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'Hollow Knight' }));
    deps.rawg.willAnswer([result(9767, 'Hollow Knight')]);

    const report = await fill({ provider: 'rawg' });

    expect(report.autoBackup).toMatch(/^auto_.*\.json$/);
    expect(deps.backups.names()).toEqual([report.autoBackup]);
    const saved = await deps.backups.read(report.autoBackup ?? '');
    expect(saved.games[0]?.rawgId).toBeNull();
  });

  it('changes nothing and makes no backup when no game has a field to fill', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'Complete', ...COMPLETE_FOR_RAWG }));

    const report = await fill({ provider: 'rawg' });

    expect(report).toMatchObject({ total: 0, autoBackup: null, filled: [] });
    expect(deps.backups.names()).toEqual([]);
    expect(deps.rawg.searches).toEqual([]);
  });

  it('searches nothing when the automatic backup fails', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'Hollow Knight' }));
    deps.backups.failNext('write');

    await expect(fill({ provider: 'rawg' })).rejects.toThrow('Simulated write failure');
    expect(deps.rawg.searches).toEqual([]);
  });

  it.each(['not_configured', 'invalid_credentials', 'network_error'] as const)(
    'stops at a %s error, keeping the games done before it',
    async (kind) => {
      const { deps, fill } = setUp(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }), storedGame(3, { title: 'C game' }));
      deps.rawg.willAnswerFor('A game', [result(1, 'A game')]);
      const failure = new ProviderError('rawg', kind, 'RAWG failed');
      deps.rawg.willAnswerFor('B game', failure);

      const report = await fill({ provider: 'rawg' });

      expect(report.error).toBe(failure);
      expect(report.filled.map((game) => game.title)).toEqual(['A game']);
      expect(deps.rawg.searches).toEqual(['A game', 'B game']);
      expect((await deps.games.findById(testId(1)))?.rawgId).toBe(1);
    }
  );

  it('stops at a failure of the application itself, such as a save that fails', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }));
    deps.rawg.willAnswer([result(1, 'A game'), result(2, 'B game')]);
    deps.games.failNext('save');

    const report = await fill({ provider: 'rawg' });

    expect(report.error?.message).toBe('Simulated save failure');
    expect(deps.rawg.searches).toEqual(['A game']);
  });

  it('notes a game in failure and goes on, for an unexpected answer or a value the domain refuses', async () => {
    const { deps, fill } = setUp(
      storedGame(1, { title: 'A game' }),
      storedGame(2, { title: 'B game' }),
      storedGame(3, { title: 'C game' })
    );
    const unexpected = new ProviderError('rawg', 'unexpected_response', 'RAWG answered something odd');
    deps.rawg.willAnswerFor('A game', unexpected);
    deps.rawg.willAnswerFor('B game', [result(2, 'B game', { releaseDate: '2017-02-30' })]);
    deps.rawg.willAnswerFor('C game', [result(3, 'C game')]);

    const report = await fill({ provider: 'rawg' });

    expect(report.failed.map((game) => [game.title, game.error])).toEqual([
      ['A game', unexpected],
      ['B game', expect.any(ValidationError)],
    ]);
    expect(report.filled.map((game) => game.title)).toEqual(['C game']);
    expect(report.error).toBeNull();
    expect((await deps.games.findById(testId(2)))?.rawgId).toBeNull();
  });

  it('leaves to do a game whose result has the id of another game, without saving it, and goes on', async () => {
    const { deps, fill } = setUp(
      storedGame(1, { title: 'Witcher 3', rawgId: 3328 }),
      storedGame(2, { title: 'The Witcher 3: Wild Hunt' }),
      storedGame(3, { title: 'Hades' })
    );
    deps.rawg.willAnswerFor('Witcher 3', [result(3328, 'Witcher 3', { metascore: null, bannerUrl: null, releaseDate: null })]);
    deps.rawg.willAnswerFor('The Witcher 3: Wild Hunt', [result(3328, 'The Witcher 3: Wild Hunt')]);
    deps.rawg.willAnswerFor('Hades', [result(1, 'Hades')]);

    const report = await fill({ provider: 'rawg' });

    expect(report.skipped).toEqual([
      { gameId: testId(2), title: 'The Witcher 3: Wild Hunt', reason: 'in_library', existingTitle: 'Witcher 3' },
    ]);
    expect(report.failed).toEqual([]);
    expect(await deps.games.findById(testId(2))).toMatchObject({ rawgId: null, metascore: null, updatedAt: BEFORE });
    expect(report.filled.map((game) => game.title)).toEqual(['Hades']);
  });

  it('leaves to do the second of two games of the same filling that get the same result, without saving it', async () => {
    // Stored twice before the rule of unique titles: both have exactly the title of the result
    const { deps, fill } = setUp(storedGame(1, { title: 'Prey' }), storedGame(2, { title: 'PREY' }));
    deps.rawg.willAnswer([result(480, 'Prey')]);

    const report = await fill({ provider: 'rawg' });

    expect(report.filled).toHaveLength(1);
    const [first] = report.filled;
    const [left] = report.skipped;
    expect(report.skipped).toEqual([{ gameId: left?.gameId, title: left?.title, reason: 'in_library', existingTitle: first?.title }]);
    expect(left?.gameId).not.toBe(first?.gameId);
    expect((await deps.games.findAll()).filter((game) => game.rawgId === 480)).toHaveLength(1);
    expect((await deps.games.findById(left?.gameId ?? ''))?.updatedAt).toEqual(BEFORE);
  });

  it('marks the results that are another game of the library, even one completed later in the filling', async () => {
    const { deps, fill } = setUp(
      storedGame(1, { title: 'Prey', releaseDate: null }),
      storedGame(2, { title: 'Prey (2017)', bannerUrl: 'b.jpg', releaseDate: '2017-05-05', metascore: createMetascore(80) }),
      storedGame(3, { title: 'Prey 2006', ...COMPLETE_FOR_RAWG, rawgId: 2006 })
    );
    const prey = [result(2006, 'Prey', { releaseDate: '2006-07-11' }), result(2017, 'Prey', { releaseDate: '2017-05-05' })];
    deps.rawg.willAnswerFor('Prey', prey);
    // Searched after « Prey »: takes the id 2017 once « Prey » is put aside
    deps.rawg.willAnswerFor('Prey (2017)', [result(2017, 'Prey (2017)')]);

    const report = await fill({ provider: 'rawg' });

    expect(report.filled.map((game) => game.title)).toEqual(['Prey (2017)']);
    expect(report.skipped).toEqual([{ gameId: testId(1), title: 'Prey', reason: 'all_in_library', existingTitle: null }]);
    expect(report.toChoose).toEqual([]);
  });

  it('offers the results of a game with the ones taken by another game marked with its title', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'Prey' }), storedGame(2, { title: 'Prey 2006', ...COMPLETE_FOR_RAWG, rawgId: 2006 }));
    const prey = [result(2006, 'Prey', { releaseDate: '2006-07-11' }), result(2017, 'Prey', { releaseDate: '2017-05-05' })];
    deps.rawg.willAnswerFor('Prey', prey);

    const report = await fill({ provider: 'rawg' });

    expect(report.toChoose).toEqual([
      {
        gameId: testId(1),
        title: 'Prey',
        candidates: [
          { candidate: prey[0], takenBy: 'Prey 2006' },
          { candidate: prey[1], takenBy: null },
        ],
      },
    ]);
  });

  it('marks the results of IGDB by their IGDB id', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'Prey' }), storedGame(2, { title: 'Prey 2006', igdbId: 7 }));
    const prey = [result(7, 'Prey', { provider: 'igdb' }), result(8, 'Prey', { provider: 'igdb' })];
    deps.igdb.willAnswerFor('Prey', prey);
    deps.igdb.willAnswerFor('Prey 2006', []);

    const report = await fill({ provider: 'igdb' });

    expect(report.toChoose[0]?.candidates.map((offer) => offer.takenBy)).toEqual(['Prey 2006', null]);
  });

  it('keeps a thrown value that is not an Error as an error', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'A game' }));
    deps.rawg.search = () => Promise.reject('offline');

    expect((await fill({ provider: 'rawg' })).error?.message).toBe('offline');
  });

  it('reports its progress and pauses between two searches only', async () => {
    const { deps, fill, pauses } = setUp(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }));
    deps.rawg.willAnswer([]);
    const progress: [number, number][] = [];

    await fill({ provider: 'rawg' }, { onProgress: (done, total) => progress.push([done, total]) });

    expect(progress).toEqual([
      [0, 2],
      [1, 2],
      [2, 2],
    ]);
    expect(pauses()).toBe(1);
  });

  it('stops after the current game when the caller aborts', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }));
    deps.rawg.willAnswer([result(1, 'A game'), result(2, 'B game')]);
    const stop = new AbortController();

    const report = await fill({ provider: 'rawg' }, { signal: stop.signal, onProgress: (done) => done === 1 && stop.abort() });

    expect(report.stopped).toBe(true);
    expect(report.filled.map((game) => game.title)).toEqual(['A game']);
    expect(deps.rawg.searches).toEqual(['A game']);
  });

  it('leaves out a game deleted while the previous ones were searched', async () => {
    const { deps, fill } = setUp(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }));
    deps.rawg.willAnswer([]);
    const original = deps.rawg.search.bind(deps.rawg);
    deps.rawg.search = async (title) => {
      if (title === 'B game') await deps.games.delete(testId(2));
      return original(title);
    };

    const report = await fill({ provider: 'rawg' });

    expect(report.skipped.map((game) => game.title)).toEqual(['A game']);
  });

  it('refuses an unknown API', async () => {
    const { fill } = setUp();
    // @ts-expect-error: the interface could send anything
    await expect(fill({ provider: 'hltb' })).rejects.toThrow(ValidationError);
  });
});
