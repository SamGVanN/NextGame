/*
 * Games store: reads both views, runs the actions through the real use cases, shows failures and
 * reads the views again so that the screen matches the storage.
 */

import { describe, it, expect } from 'vitest';
import { EN } from '../../../presentation/i18n/en';
import { createGamesStore } from '../../../presentation/stores/games.svelte';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { PLATFORM_PC } from '../../domain/gameFactory';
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
});
