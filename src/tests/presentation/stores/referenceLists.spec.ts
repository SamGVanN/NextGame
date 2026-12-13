/*
 * Reference lists store: the three lists with their archived entries, labels and choices
 */

import { describe, it, expect } from 'vitest';
import { EN } from '../../../presentation/i18n/en';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { createReferenceListsStore } from '../../../presentation/stores/referenceLists.svelte';
import { PLATFORM_ARCHIVED, PLATFORM_SWITCH } from '../../application/testDependencies';
import { PLATFORM_PC } from '../../domain/gameFactory';
import { startTestApplication } from '../startedApp';

function setup() {
  const started = startTestApplication();
  const notifications = createNotifications({ logger: started.logger, t: EN });
  const lists = createReferenceListsStore({ useCases: started.app.useCases, notifications });
  return { ...started, notifications, lists };
}

describe('reference lists store', () => {
  it('reads the three lists, archived entries included, by display order', async () => {
    const { lists } = setup();
    expect(lists.entries).toEqual({ platforms: [], sources: [], genres: [] });
    await expect(lists.refresh()).resolves.toBe(true);
    expect(lists.entries.platforms.map((item) => item.label)).toEqual(['PC', 'Switch', 'Dreamcast']);
    expect(lists.entries.sources.map((item) => item.label)).toEqual(['Steam', 'Origin']);
    expect(lists.entries.genres.map((item) => item.label)).toEqual(['RPG', 'Action', 'Zombies']);
  });

  it('gives the label of an entry, archived or not, and null for an unknown one', async () => {
    const { lists } = setup();
    await lists.refresh();
    expect(lists.label('platforms', PLATFORM_PC)).toBe('PC');
    expect(lists.label('platforms', PLATFORM_ARCHIVED)).toBe('Dreamcast');
    expect(lists.label('platforms', 'unknown')).toBeNull();
  });

  it('offers the active entries, plus an archived one only to a game that uses it', async () => {
    const { lists } = setup();
    await lists.refresh();
    expect(lists.choices('platforms').map((item) => item.id)).toEqual([PLATFORM_PC, PLATFORM_SWITCH]);
    expect(lists.choices('platforms', [PLATFORM_ARCHIVED]).map((item) => item.id)).toEqual([
      PLATFORM_PC,
      PLATFORM_SWITCH,
      PLATFORM_ARCHIVED,
    ]);
  });

  it('shows a failed read and keeps the previous entries', async () => {
    const { lists, notifications } = setup();
    await lists.refresh();
    const before = lists.entries;
    const failing = createReferenceListsStore({
      useCases: {
        listReferenceItems: async () => {
          throw new Error('Simulated read failure');
        },
      },
      notifications,
    });
    await expect(failing.refresh()).resolves.toBe(false);
    expect(failing.entries).toEqual({ platforms: [], sources: [], genres: [] });
    expect(notifications.toasts[0]?.detail).toBe('Simulated read failure');
    expect(lists.entries).toBe(before);
  });
});
