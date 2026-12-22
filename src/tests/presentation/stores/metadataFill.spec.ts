/*
 * Metadata fill: the filling from one API, the queue of choices for the games with several results
 * (choose, skip, stop), the report, and the failures shown and logged
 */

import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import type { Game } from '../../../domain/entities/Game';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { EN } from '../../../presentation/i18n/en';
import { createGamesStore } from '../../../presentation/stores/games.svelte';
import { createMetadataFill } from '../../../presentation/stores/metadataFill.svelte';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { storedGame, testId } from '../../application/testDependencies';
import { candidate } from '../pages/pageTest';
import { startTestApplication } from '../startedApp';

function setup(...games: Game[]) {
  const started = startTestApplication(games);
  const notifications = createNotifications({ logger: started.logger, t: EN });
  const gamesStore = createGamesStore({ useCases: started.app.useCases, notifications });
  const fill = createMetadataFill({
    useCases: started.app.useCases,
    games: gamesStore,
    notifications,
    logger: started.logger,
    t: EN,
  });
  return { ...started, notifications, gamesStore, fill };
}

const messages = (notifications: { toasts: readonly { message: string }[] }) =>
  notifications.toasts.map((toast) => toast.message);

describe('metadata fill', () => {
  it('fills what it can, asks for the games with several results, then reports', async () => {
    const { fill, deps, gamesStore } = setup(
      storedGame(1, { title: 'Hollow Knight' }),
      storedGame(2, { title: 'DOOM', metascore: createMetascore(60) }),
      storedGame(3, { title: 'Prey' }),
      storedGame(4, { title: 'Unknown' })
    );
    deps.rawg.willAnswerFor('Hollow Knight', [candidate(9767, 'Hollow Knight')]);
    deps.rawg.willAnswerFor('DOOM', [candidate(1, 'DOOM', { releaseDate: '1993-12-10' }), candidate(2, 'DOOM')]);
    deps.rawg.willAnswerFor('Prey', [candidate(3, 'Prey'), candidate(4, 'Prey')]);

    await fill.start('rawg');

    expect(fill.running).toBeNull();
    expect(gamesStore.find(testId(1))?.rawgId).toBe(9767);
    expect(fill.queue).toMatchObject({ provider: 'rawg', position: 1, total: 2, current: { title: 'DOOM' } });
    expect(fill.summary).toBeNull();

    await fill.choose(fill.queue!.current.candidates[0]!);

    const doom = await deps.games.findById(testId(2));
    expect(doom).toMatchObject({ rawgId: 1, releaseDate: '1993-12-10', metascore: 60 });
    expect(gamesStore.find(testId(2))?.rawgId).toBe(1);
    expect(fill.queue).toMatchObject({ position: 2, current: { title: 'Prey' } });
    expect(deps.rawg.searches).toHaveLength(4);

    fill.skip();

    expect(fill.queue).toBeNull();
    expect(fill.summary).toMatchObject({
      provider: 'rawg',
      completed: [
        { gameId: testId(1), title: 'Hollow Knight' },
        { gameId: testId(2), title: 'DOOM' },
      ],
      unchanged: 0,
      toDo: [
        { gameId: testId(4), title: 'Unknown', reason: 'no_result', existingTitle: null },
        { gameId: testId(3), title: 'Prey', reason: 'skipped', existingTitle: null },
      ],
      failed: [],
      stopped: false,
      interrupted: false,
    });
    expect(fill.summary?.autoBackup).toMatch(/^auto_/);
    expect((await deps.games.findById(testId(3)))?.rawgId).toBeNull();

    fill.closeSummary();
    expect(fill.summary).toBeNull();
  });

  it('shows the report at once when no game needs a choice', async () => {
    const { fill, deps } = setup(storedGame(1, { title: 'Hollow Knight' }));
    deps.rawg.willAnswer([candidate(9767, 'Hollow Knight')]);

    await fill.start('igdb');

    expect(deps.igdb.searches).toEqual(['Hollow Knight']);
    expect(fill.queue).toBeNull();
    expect(fill.summary).toMatchObject({ provider: 'igdb', completed: [], toDo: [{ reason: 'no_result' }] });
  });

  it('says so when no game has anything to fill, without a report', async () => {
    const { fill, notifications } = setup();

    await fill.start('rawg');

    expect(messages(notifications)).toEqual([EN.fill.nothingToFill('RAWG')]);
    expect(fill.summary).toBeNull();
  });

  it('ends the queue on Stop choosing: the game shown and the next ones are left to do', async () => {
    const { fill, deps } = setup(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }), storedGame(3, { title: 'C game' }));
    deps.rawg.willAnswer([candidate(1, 'Other'), candidate(2, 'Another')]);
    await fill.start('rawg');
    fill.skip();

    fill.stopChoosing();

    expect(fill.queue).toBeNull();
    expect(fill.summary?.toDo).toEqual([
      { gameId: testId(1), title: 'A game', reason: 'skipped', existingTitle: null },
      { gameId: testId(2), title: 'B game', reason: 'not_reviewed', existingTitle: null },
      { gameId: testId(3), title: 'C game', reason: 'not_reviewed', existingTitle: null },
    ]);
    // Nothing to do once the queue is over
    fill.stopChoosing();
    fill.skip();
    await fill.choose({ candidate: candidate(1, 'Other'), takenBy: null });
    expect(fill.summary?.toDo).toHaveLength(3);
  });

  it('ignores Skip and Stop choosing while a choice is applied', async () => {
    const { fill, deps } = setup(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }));
    deps.rawg.willAnswer([candidate(1, 'Other'), candidate(2, 'Another')]);
    await fill.start('rawg');

    const choosing = fill.choose(fill.queue!.current.candidates[0]!);
    expect(fill.applying).toBe(true);
    fill.skip();
    fill.stopChoosing();
    await fill.choose(fill.queue!.current.candidates[1]!);
    await choosing;

    expect(fill.queue).toMatchObject({ position: 2, current: { title: 'B game' } });
    expect((await deps.games.findById(testId(1)))?.rawgId).toBe(1);
  });

  it('shows a choice that cannot be applied, and leaves the game to do', async () => {
    const { fill, deps, notifications } = setup(storedGame(1, { title: 'A game' }));
    deps.rawg.willAnswer([candidate(1, 'Other'), candidate(2, 'Another')]);
    await fill.start('rawg');
    deps.games.failNext('save');

    await fill.choose(fill.queue!.current.candidates[0]!);

    expect(fill.applying).toBe(false);
    expect(messages(notifications)).toEqual([EN.errors.unexpected.message]);
    expect(fill.summary?.toDo).toEqual([{ gameId: testId(1), title: 'A game', reason: 'choice_failed', existingTitle: null }]);
  });

  it('shows the error that stops the filling, alone when nothing was done', async () => {
    const { fill, deps, notifications } = setup(storedGame(1, { title: 'A game' }));
    deps.rawg.failNext(new ProviderError('rawg', 'not_configured', 'No RAWG key'));

    await fill.start('rawg');

    expect(messages(notifications)).toEqual([EN.errors.provider.not_configured('RAWG').message]);
    expect(fill.summary).toBeNull();
    expect(fill.queue).toBeNull();
  });

  it('reports what was done before the error that stopped the filling', async () => {
    const { fill, deps, notifications } = setup(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }));
    deps.rawg.willAnswerFor('A game', [candidate(1, 'A game')]);
    deps.rawg.willAnswerFor('B game', new ProviderError('rawg', 'network_error', 'RAWG unreachable'));

    await fill.start('rawg');

    expect(messages(notifications)).toEqual([EN.errors.provider.network_error('RAWG').message]);
    expect(fill.summary).toMatchObject({ completed: [{ title: 'A game' }], interrupted: true });
  });

  it('shows a failure to start, such as a backup that fails, and reads the lists again', async () => {
    const { fill, deps, notifications, logger } = setup(storedGame(1, { title: 'A game' }));
    deps.backups.failNext('write');

    await fill.start('rawg');

    expect(messages(notifications)).toEqual([EN.errors.unexpected.message]);
    expect(logger.entries).toEqual([{ level: 'error', message: 'Error shown to the user: Simulated write failure' }]);
    expect(fill.running).toBeNull();
    expect(deps.rawg.searches).toEqual([]);
  });

  it('lists the games that failed with what to do, and logs a refused value as error', async () => {
    const { fill, deps, logger } = setup(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }));
    deps.rawg.willAnswerFor('A game', new ProviderError('rawg', 'unexpected_response', 'RAWG answered something odd'));
    deps.rawg.willAnswerFor('B game', [candidate(2, 'B game', { releaseDate: '2017-02-30' })]);

    await fill.start('rawg');

    expect(fill.summary?.failed).toEqual([
      { gameId: testId(1), title: 'A game', ...EN.errors.provider.unexpected_response('RAWG') },
      { gameId: testId(2), title: 'B game', ...EN.errors.validation },
    ]);
    // The provider logs its own failures: only the refused value is logged here
    expect(logger.entries).toEqual([
      { level: 'error', message: expect.stringMatching(/^ValidationError while filling rawg metadata of "B game": /) },
    ]);
  });

  it('leaves to do a game whose result is another game of the library, with its title, logged as info', async () => {
    const { fill, deps, logger } = setup(
      storedGame(1, { title: 'Witcher 3', rawgId: 3328, bannerUrl: 'b.jpg', releaseDate: '2015-05-19', metascore: createMetascore(93) }),
      storedGame(2, { title: 'The Witcher 3: Wild Hunt' })
    );
    deps.rawg.willAnswer([candidate(3328, 'The Witcher 3: Wild Hunt')]);

    await fill.start('rawg');

    expect(fill.summary).toMatchObject({
      failed: [],
      toDo: [{ gameId: testId(2), title: 'The Witcher 3: Wild Hunt', reason: 'in_library', existingTitle: 'Witcher 3' }],
    });
    expect(logger.entries).toEqual([
      {
        level: 'info',
        message: 'Already in the library while filling rawg metadata of "The Witcher 3: Wild Hunt": the result, as "Witcher 3"',
      },
    ]);
    expect((await deps.games.findById(testId(2)))?.rawgId).toBeNull();
  });

  it('marks a result that is another game of the library, and does not apply it', async () => {
    const { fill, deps, notifications } = setup(
      storedGame(1, { title: 'Witcher 3', rawgId: 3328, bannerUrl: 'b.jpg', releaseDate: '2015-05-19', metascore: createMetascore(93) }),
      storedGame(2, { title: 'Witcher' })
    );
    deps.rawg.willAnswer([candidate(3328, 'The Witcher 3: Wild Hunt'), candidate(20, 'The Witcher')]);
    await fill.start('rawg');
    expect(fill.queue?.current.candidates.map((offer) => offer.takenBy)).toEqual(['Witcher 3', null]);

    await fill.choose(fill.queue!.current.candidates[0]!);

    expect(fill.applying).toBe(false);
    expect(fill.queue).toMatchObject({ position: 1, current: { title: 'Witcher' } });
    expect(notifications.toasts).toEqual([]);
    expect((await deps.games.findById(testId(2)))?.rawgId).toBeNull();

    await fill.choose(fill.queue!.current.candidates[1]!);

    expect(fill.summary).toMatchObject({ completed: [{ gameId: testId(2) }], toDo: [] });
    expect((await deps.games.findById(testId(2)))?.rawgId).toBe(20);
  });

  it('marks the results taken by a choice of the queue, and leaves to do a game whose results are all taken', async () => {
    const { fill, deps, logger } = setup(
      storedGame(1, { title: 'A game' }),
      storedGame(2, { title: 'B game' }),
      storedGame(3, { title: 'C game' })
    );
    deps.rawg.willAnswerFor('A game', [candidate(1, 'Other'), candidate(2, 'Another')]);
    deps.rawg.willAnswerFor('B game', [candidate(1, 'Other'), candidate(2, 'Another')]);
    deps.rawg.willAnswerFor('C game', [candidate(1, 'Other')]);
    await fill.start('rawg');

    await fill.choose(fill.queue!.current.candidates[0]!);

    expect(fill.queue).toMatchObject({ position: 2, total: 3, current: { title: 'B game' } });
    expect(fill.queue?.current.candidates.map((offer) => offer.takenBy)).toEqual(['A game', null]);

    await fill.choose(fill.queue!.current.candidates[1]!);

    expect(fill.queue).toBeNull();
    expect(fill.summary).toMatchObject({
      completed: [{ title: 'A game' }, { title: 'B game' }],
      toDo: [{ gameId: testId(3), title: 'C game', reason: 'all_in_library', existingTitle: null }],
    });
    expect(logger.entries).toEqual([
      { level: 'info', message: 'Already in the library while filling rawg metadata of "C game": every result' },
    ]);
  });

  it('leaves to do a game whose results are all other games of the library, without showing it', async () => {
    const complete = { bannerUrl: 'b.jpg', releaseDate: '2006-07-11', metascore: createMetascore(80) };
    const { fill, deps, logger } = setup(
      storedGame(1, { title: 'Prey' }),
      storedGame(2, { title: 'Prey 2006', rawgId: 2006, ...complete }),
      storedGame(3, { title: 'Prey 2017', rawgId: 2017, ...complete })
    );
    deps.rawg.willAnswer([candidate(2006, 'Prey'), candidate(2017, 'Prey')]);

    await fill.start('rawg');

    expect(fill.queue).toBeNull();
    expect(fill.summary?.toDo).toEqual([{ gameId: testId(1), title: 'Prey', reason: 'all_in_library', existingTitle: null }]);
    expect(logger.entries).toEqual([
      { level: 'info', message: 'Already in the library while filling rawg metadata of "Prey": every result' },
    ]);
  });

  it('shows a choice refused because another game took its id meanwhile, and does not count it completed', async () => {
    const { fill, deps, notifications, logger } = setup(storedGame(2, { title: 'Witcher' }));
    deps.rawg.willAnswer([candidate(3328, 'The Witcher 3: Wild Hunt'), candidate(20, 'The Witcher')]);
    await fill.start('rawg');
    await deps.games.save(storedGame(1, { title: 'Witcher 3', rawgId: 3328 }));

    await fill.choose(fill.queue!.current.candidates[0]!);

    const refusal = EN.errors.duplicateGame('Witcher 3', 'rawgId');
    expect(notifications.toasts).toEqual([expect.objectContaining({ tone: 'error', ...refusal })]);
    expect(logger.entries).toEqual([{ level: 'info', message: expect.stringContaining('DuplicateGameError') }]);
    expect(fill.summary).toMatchObject({ completed: [], toDo: [{ gameId: testId(2), reason: 'choice_failed' }] });
    expect((await deps.games.findById(testId(2)))?.rawgId).toBeNull();
  });

  it('stops after the current game when asked, and says so in the report', async () => {
    const { fill, deps } = setup(storedGame(1, { title: 'A game' }), storedGame(2, { title: 'B game' }));
    deps.rawg.willAnswer([]);
    const search = deps.rawg.search.bind(deps.rawg);
    const seen: (string | boolean | null)[] = [];
    deps.rawg.search = async (title) => {
      seen.push(fill.running, fill.stopping);
      fill.stop();
      seen.push(fill.stopping);
      return search(title);
    };

    await fill.start('rawg');

    expect(seen).toEqual(['rawg', false, true]);
    expect(deps.rawg.searches).toEqual(['A game']);
    expect(fill.summary).toMatchObject({ stopped: true, toDo: [{ title: 'A game', reason: 'no_result' }] });
    // Nothing to stop any more
    fill.stop();
    expect(fill.stopping).toBe(true);
  });

  it('follows the progress, and starts no second filling meanwhile', async () => {
    const { fill, deps } = setup(storedGame(1, { title: 'A game' }));
    deps.rawg.willAnswer([]);
    const progress: unknown[] = [];
    const search = deps.rawg.search.bind(deps.rawg);
    deps.rawg.search = async (title) => {
      progress.push(fill.progress);
      await fill.start('igdb');
      return search(title);
    };

    await fill.start('rawg');

    expect(progress).toEqual([{ done: 0, total: 1 }]);
    expect(fill.progress).toBeNull();
    expect(deps.igdb.searches).toEqual([]);
  });
});
