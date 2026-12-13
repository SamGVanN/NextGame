/*
 * Games store: reads both views, runs the actions through the real use cases, shows failures and
 * reads the views again so that the screen matches the storage.
 */

import { describe, it, expect } from 'vitest';
import { EN } from '../../../presentation/i18n/en';
import { createGamesStore } from '../../../presentation/stores/games.svelte';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { PLATFORM_PC, SOURCE_STEAM } from '../../domain/gameFactory';
import { collection, testId } from '../../application/testDependencies';
import { startTestApplication } from '../startedApp';

function setup() {
  const started = startTestApplication(collection());
  const notifications = createNotifications({ logger: started.logger, t: EN });
  const games = createGamesStore({ useCases: started.app.useCases, notifications });
  return { ...started, notifications, games };
}

function titles(list: readonly { title: string }[] | undefined): string[] {
  return (list ?? []).map((game) => game.title);
}

describe('games store', () => {
  it('is empty until the first read', () => {
    const { games } = setup();
    expect(games.lists).toBeNull();
    expect(games.ranking).toBeNull();
    expect(games.showFinished).toBe(false);
  });

  it('reads both lists and the ranking (owned game first on a tie)', async () => {
    const { games } = setup();
    await expect(games.refresh()).resolves.toBe(true);
    expect(titles(games.lists?.owned.ranked)).toEqual(['Game 1', 'Game 2', 'Game 3']);
    expect(titles(games.lists?.wishlist.ranked)).toEqual(['Game 11', 'Game 12']);
    expect(games.ranking?.ranked.map((entry) => entry.game.title)).toEqual([
      'Game 1',
      'Game 2',
      'Game 11',
      'Game 3',
      'Game 12',
    ]);
    expect(games.ranking?.finished).toEqual([]);
  });

  it('adds the finished games to the ranking on demand', async () => {
    const { games } = setup();
    await games.setShowFinished(true);
    expect(games.showFinished).toBe(true);
    expect(titles(games.ranking?.finished)).toEqual(['Game 20']);
  });

  it('moves a game and shows the new order at once', async () => {
    const { games } = setup();
    await games.refresh();
    const outcome = await games.moveGame({ gameId: testId(3), newRank: 1 });
    expect(outcome).toEqual({ ok: true, value: undefined });
    expect(titles(games.lists?.owned.ranked)).toEqual(['Game 3', 'Game 1', 'Game 2']);
  });

  it('shows the new order before the move is saved, so a dropped card does not jump back (R07-2)', async () => {
    const started = startTestApplication(collection());
    const notifications = createNotifications({ logger: started.logger, t: EN });
    let save = (): void => undefined;
    const moveGame = () => new Promise<void>((resolve) => (save = resolve));
    const games = createGamesStore({ useCases: { ...started.app.useCases, moveGame }, notifications });
    await games.refresh();
    const moving = games.moveGame({ gameId: testId(3), newRank: 1 });
    expect(titles(games.lists?.owned.ranked)).toEqual(['Game 3', 'Game 1', 'Game 2']);
    expect(games.lists?.owned.ranked.map((game) => game.manualRank)).toEqual([1, 2, 3]);
    expect(titles(games.lists?.wishlist.ranked)).toEqual(['Game 11', 'Game 12']);
    save();
    await moving;
    // Read again from the storage, where nothing moved: the screen shows what is stored
    expect(titles(games.lists?.owned.ranked)).toEqual(['Game 1', 'Game 2', 'Game 3']);
  });

  it('moves a wish-list game in its own list only', async () => {
    const { games } = setup();
    await games.refresh();
    const moving = games.moveGame({ gameId: testId(12), newRank: 1 });
    expect(titles(games.lists?.wishlist.ranked)).toEqual(['Game 12', 'Game 11']);
    expect(titles(games.lists?.owned.ranked)).toEqual(['Game 1', 'Game 2', 'Game 3']);
    await moving;
    expect(titles(games.lists?.wishlist.ranked)).toEqual(['Game 12', 'Game 11']);
  });

  it('leaves the lists to the use case before the first read', async () => {
    const { games } = setup();
    const outcome = await games.moveGame({ gameId: testId(3), newRank: 1 });
    expect(outcome.ok).toBe(true);
    expect(titles(games.lists?.owned.ranked)).toEqual(['Game 3', 'Game 1', 'Game 2']);
  });

  it('runs every action through its use case', async () => {
    const { games, deps } = setup();
    const added = await games.addGame({
      title: 'New game',
      owned: true,
      platformId: PLATFORM_PC,
      status: 'todo',
      releaseState: 'released',
    });
    expect(added.ok).toBe(true);
    await games.updateGame({ gameId: testId(1), changes: { notes: 'great' } });
    await games.setOwned({ gameId: testId(2), owned: false });
    await games.setStatus({ gameId: testId(11), status: 'finished' });
    await games.deleteGame({ gameId: testId(12) });
    const stored = new Map(deps.games.all().map((game) => [game.id, game]));
    expect([...stored.values()].some((game) => game.title === 'New game')).toBe(true);
    expect(stored.get(testId(1))?.notes).toBe('great');
    expect(stored.get(testId(2))?.owned).toBe(false);
    expect(stored.get(testId(11))?.status).toBe('finished');
    expect(stored.has(testId(12))).toBe(false);
    expect(titles(games.lists?.wishlist.ranked)).toEqual(['Game 2']);
  });

  it('shows a failure in a toast, changes nothing, and reads the views again', async () => {
    const { games, deps, notifications, logger } = setup();
    await games.refresh();
    deps.games.failNext('saveAll');
    const outcome = await games.moveGame({ gameId: testId(3), newRank: 1 });
    expect(outcome).toEqual({ ok: false });
    expect(notifications.toasts[0]).toMatchObject({ tone: 'error', detail: 'Simulated saveAll failure' });
    expect(logger.entries).toEqual([{ level: 'error', message: 'Error shown to the user: Simulated saveAll failure' }]);
    expect(titles(games.lists?.owned.ranked)).toEqual(['Game 1', 'Game 2', 'Game 3']);
  });

  it('shows a refused input as a validation error', async () => {
    const { games, notifications } = setup();
    await games.moveGame({ gameId: testId(3), newRank: 0 });
    expect(notifications.toasts[0]?.message).toBe(EN.errors.validation.message);
  });

  it('shows a missing game as such', async () => {
    const { games, notifications } = setup();
    await games.deleteGame({ gameId: testId(99) });
    expect(notifications.toasts[0]?.message).toBe(EN.errors.notFound.message);
  });

  it('keeps the last views when a read fails', async () => {
    const { games, notifications } = setup();
    await games.refresh();
    const before = games.lists;
    // A rankable game without rank: corrupted data that the read refuses
    const corrupted = startTestApplication([{ ...collection()[0]!, manualRank: null }]);
    const failing = createGamesStore({ useCases: corrupted.app.useCases, notifications });
    await expect(failing.refresh()).resolves.toBe(false);
    expect(failing.lists).toBeNull();
    expect(notifications.toasts).toHaveLength(1);
    expect(games.lists).toBe(before);
  });

  it('finds a game of the lists, ranked or not, and nothing before the first read', async () => {
    const { games } = setup();
    expect(games.find(testId(1))).toBeNull();
    expect(games.all).toEqual([]);
    await games.refresh();
    expect(games.all.map((game) => game.title)).toEqual(['Game 1', 'Game 2', 'Game 3', 'Game 20', 'Game 11', 'Game 12']);
    expect(games.find(testId(12))?.title).toBe('Game 12');
    expect(games.find(testId(20))?.title).toBe('Game 20');
    expect(games.find(testId(99))).toBeNull();
  });

  it('saves a sheet: possession, then status, then the other fields', async () => {
    const { games, deps } = setup();
    // Game 11 joins the owned games with a source: only possible once it is owned
    const saved = await games.saveGame(testId(11), {
      owned: true,
      status: 'playing',
      changes: { sourceId: SOURCE_STEAM, notes: 'bought' },
    });
    expect(saved).toBe(true);
    expect(deps.games.all().find((game) => game.id === testId(11))).toMatchObject({
      owned: true,
      status: 'playing',
      sourceId: SOURCE_STEAM,
      notes: 'bought',
    });
    // A game joining the owned games goes to the top
    expect(titles(games.lists?.owned.ranked)).toEqual(['Game 11', 'Game 1', 'Game 2', 'Game 3']);
  });

  it('saves only the parts of a sheet that changed', async () => {
    const { games, deps } = setup();
    await expect(games.saveGame(testId(2), { changes: { notes: 'only notes' } })).resolves.toBe(true);
    await expect(games.saveGame(testId(3), { status: 'finished', changes: {} })).resolves.toBe(true);
    const stored = new Map(deps.games.all().map((game) => [game.id, game]));
    expect(stored.get(testId(2))).toMatchObject({ notes: 'only notes', owned: true, status: 'todo' });
    expect(stored.get(testId(3))).toMatchObject({ status: 'finished', manualRank: null });
  });

  it('stops a sheet at the first failure, shows it, and shows what was saved before', async () => {
    const { games, deps, notifications } = setup();
    await games.refresh();
    // setOwned works, then updateGame is refused: a game that is not owned has no source
    const saved = await games.saveGame(testId(2), { owned: false, changes: { sourceId: SOURCE_STEAM } });
    expect(saved).toBe(false);
    expect(notifications.toasts[0]?.message).toBe(EN.errors.validation.message);
    expect(deps.games.all().find((game) => game.id === testId(2))).toMatchObject({ owned: false, sourceId: null });
    expect(titles(games.lists?.wishlist.ranked)).toEqual(['Game 11', 'Game 12', 'Game 2']);
  });
});
