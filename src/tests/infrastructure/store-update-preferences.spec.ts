/*
 * StoreUpdatePreferences tests, on a store kept in memory in place of tauri-plugin-store, shared
 * with the API access as in the application
 */

import { describe, it, expect } from 'vitest';
import { ValidationError } from '../../domain/errors/ValidationError';
import { API_ACCESS_KEY, StoreSettingsRepository, type KeyValueStore } from '../../infrastructure/settings/StoreSettingsRepository';
import { StoreUpdatePreferences, UPDATES_KEY, shareStore } from '../../infrastructure/settings/StoreUpdatePreferences';

/** The plugin's Store, in memory: values are copied like the JSON file would */
class MemoryStore implements KeyValueStore {
  readonly values = new Map<string, unknown>();
  saved: Record<string, unknown> | null = null;

  async get<T>(key: string): Promise<T | undefined> {
    return structuredClone(this.values.get(key)) as T | undefined;
  }

  async set(key: string, value: unknown): Promise<void> {
    this.values.set(key, JSON.parse(JSON.stringify(value)));
  }

  async save(): Promise<void> {
    this.saved = Object.fromEntries(this.values);
  }
}

function setup() {
  const store = new MemoryStore();
  let openings = 0;
  const open = shareStore(async () => {
    openings += 1;
    return store;
  });
  return { store, preferences: new StoreUpdatePreferences(open), settings: new StoreSettingsRepository(open), openings: () => openings };
}

describe('StoreUpdatePreferences', () => {
  it('does not search at each start before the user chooses', async () => {
    expect(await setup().preferences.load()).toEqual({ checkAtStartup: false });
  });

  it('gives back what it saved, under its own key', async () => {
    const { store, preferences } = setup();
    await preferences.save({ checkAtStartup: true });
    expect(await preferences.load()).toEqual({ checkAtStartup: true });
    expect(store.saved).toEqual({ [UPDATES_KEY]: { checkAtStartup: true } });
  });

  it('names the damaged field, never touching the API access', async () => {
    const { store, preferences, settings } = setup();
    await settings.save({ rawgApiKey: 'rawg-key', igdbClientId: null, igdbClientSecret: null, igdbToken: null });
    await store.set(UPDATES_KEY, { checkAtStartup: 'yes' });
    await expect(preferences.load()).rejects.toThrow(ValidationError);
    await expect(preferences.load()).rejects.toThrow('(updates.checkAtStartup)');
    expect((await settings.load()).rawgApiKey).toBe('rawg-key');
  });

  it('keeps the API access when it saves, and the other way round: both share one store', async () => {
    const { store, preferences, settings, openings } = setup();
    await settings.save({ rawgApiKey: 'rawg-key', igdbClientId: null, igdbClientSecret: null, igdbToken: null });
    await preferences.save({ checkAtStartup: true });
    expect(Object.keys(store.saved!).sort()).toEqual([API_ACCESS_KEY, UPDATES_KEY]);
    expect(openings()).toBe(1);
  });
});

describe('shareStore', () => {
  it('opens the store again after a failed opening', async () => {
    const store = new MemoryStore();
    let attempts = 0;
    const open = shareStore(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('store locked');
      return store;
    });
    await expect(open()).rejects.toThrow('store locked');
    expect(await open()).toBe(store);
    expect(await open()).toBe(store);
    expect(attempts).toBe(2);
  });
});
