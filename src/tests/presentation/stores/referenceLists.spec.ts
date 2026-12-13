/*
 * Reference lists store: the three lists with their archived entries, labels and choices
 */

import { describe, it, expect } from 'vitest';
import { EN } from '../../../presentation/i18n/en';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { createReferenceListsStore } from '../../../presentation/stores/referenceLists.svelte';
import { PLATFORM_ARCHIVED, PLATFORM_SWITCH, generatedId } from '../../application/testDependencies';
import { PLATFORM_PC } from '../../domain/gameFactory';
import { startTestApplication } from '../startedApp';

function setup() {
  const started = startTestApplication();
  const notifications = createNotifications({ logger: started.logger, t: EN });
  const lists = createReferenceListsStore({ useCases: started.app.useCases, notifications, t: EN });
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
        ...setup().app.useCases,
        listReferenceItems: async () => {
          throw new Error('Simulated read failure');
        },
      },
      notifications,
      t: EN,
    });
    await expect(failing.refresh()).resolves.toBe(false);
    expect(failing.entries).toEqual({ platforms: [], sources: [], genres: [] });
    expect(notifications.toasts[0]?.detail).toBe('Simulated read failure');
    expect(lists.entries).toBe(before);
  });

  it('splits each list into its active and its archived entries, by display order', async () => {
    const { lists } = setup();
    await lists.refresh();
    expect(lists.active('platforms').map((item) => item.label)).toEqual(['PC', 'Switch']);
    expect(lists.archived('platforms').map((item) => item.label)).toEqual(['Dreamcast']);
  });

  it('adds, renames, archives and unarchives an entry, and reads the lists again each time', async () => {
    const { lists, deps } = setup();
    await lists.refresh();
    const added = await lists.add('platforms', 'Xbox');
    expect(added).toMatchObject({ ok: true, value: { id: generatedId(1), label: 'Xbox' } });
    expect(lists.active('platforms').map((item) => item.label)).toEqual(['PC', 'Switch', 'Xbox']);
    await lists.rename('platforms', generatedId(1), 'Xbox Series');
    expect(lists.label('platforms', generatedId(1))).toBe('Xbox Series');
    await lists.archive('platforms', PLATFORM_SWITCH);
    expect(lists.choices('platforms').map((item) => item.label)).toEqual(['PC', 'Xbox Series']);
    expect(lists.archived('platforms').map((item) => item.label)).toEqual(['Switch', 'Dreamcast']);
    await lists.unarchive('platforms', PLATFORM_ARCHIVED);
    expect(lists.active('platforms').map((item) => item.label)).toEqual(['PC', 'Dreamcast', 'Xbox Series']);
    expect((await deps.platforms.findById(PLATFORM_SWITCH))?.archived).toBe(true);
  });

  it('shows the new order before it is saved, so a dropped value does not jump back (R08-4)', async () => {
    const started = startTestApplication();
    const notifications = createNotifications({ logger: started.logger, t: EN });
    let save = (): void => undefined;
    const reorderReferenceItems = () => new Promise<never[]>((resolve) => (save = () => resolve([])));
    const lists = createReferenceListsStore({
      useCases: { ...started.app.useCases, reorderReferenceItems },
      notifications,
      t: EN,
    });
    await lists.refresh();
    const switchId = lists.active('platforms')[1]!.id;
    const moving = lists.move('platforms', switchId, 0);
    expect(lists.entries.platforms.map((item) => item.label)).toEqual(['Switch', 'PC', 'Dreamcast']);
    save();
    await moving;
    // Read again from the storage, where nothing moved
    expect(lists.entries.platforms.map((item) => item.label)).toEqual(['PC', 'Switch', 'Dreamcast']);
  });

  it('moves an active entry and keeps the archived ones after the active ones, in their order', async () => {
    const { lists, deps } = setup();
    await lists.refresh();
    await lists.add('platforms', 'Xbox');
    await lists.move('platforms', generatedId(1), 0);
    expect(lists.entries.platforms.map((item) => item.label)).toEqual(['Xbox', 'PC', 'Switch', 'Dreamcast']);
    await lists.move('platforms', generatedId(1), 2);
    expect(lists.entries.platforms.map((item) => item.label)).toEqual(['PC', 'Switch', 'Xbox', 'Dreamcast']);
    const stored = await deps.platforms.findAll({ includeArchived: true });
    expect(stored.map((item) => [item.label, item.sortOrder])).toEqual([
      ['PC', 0],
      ['Switch', 1],
      ['Xbox', 2],
      ['Dreamcast', 3],
    ]);
  });

  it('refuses a taken or empty name with what to do, logged as info: the user can correct it', async () => {
    const { lists, notifications, logger } = setup();
    await lists.refresh();
    await expect(lists.add('platforms', 'pc')).resolves.toEqual({ ok: false });
    await expect(lists.rename('platforms', PLATFORM_PC, '  ')).resolves.toEqual({ ok: false });
    expect(notifications.toasts.map((toast) => toast.message)).toEqual([
      EN.values.nameRefused.message,
      EN.values.nameRefused.message,
    ]);
    expect(notifications.toasts[0]?.detail).toMatch(/PC|pc/);
    expect(logger.entries.map((entry) => entry.level)).toEqual(['info', 'info']);
    expect(lists.active('platforms').map((item) => item.label)).toEqual(['PC', 'Switch']);
  });

  it('shows a failed change and still reads the lists again, so that they match what is stored', async () => {
    const { lists, notifications, deps, logger } = setup();
    await lists.refresh();
    deps.platforms.failNext('save');
    const before = lists.entries;
    await expect(lists.rename('platforms', PLATFORM_PC, 'Windows')).resolves.toEqual({ ok: false });
    expect(lists.entries).not.toBe(before);
    expect(lists.label('platforms', PLATFORM_PC)).toBe('PC');
    expect(notifications.toasts[0]?.message).toBe(EN.errors.unexpected.message);
    expect(logger.entries.map((entry) => entry.level)).toEqual(['error']);
  });
});
