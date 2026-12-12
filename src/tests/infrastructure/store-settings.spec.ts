/*
 * StoreSettingsRepository tests, on a store kept in memory in place of tauri-plugin-store
 */

import { describe, it, expect } from 'vitest';
import { EMPTY_SETTINGS, type Settings } from '../../application/ports/SettingsRepository';
import { ValidationError } from '../../domain/errors/ValidationError';
import { API_ACCESS_KEY, StoreSettingsRepository, type KeyValueStore } from '../../infrastructure/settings/StoreSettingsRepository';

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

const SETTINGS: Settings = {
  rawgApiKey: 'rawg-key',
  igdbClientId: 'client-id',
  igdbClientSecret: 'client-secret',
  igdbToken: { accessToken: 'token', expiresAt: new Date('2027-02-08T12:00:00.000Z') },
};

function setup() {
  const store = new MemoryStore();
  let openings = 0;
  const repository = new StoreSettingsRepository(async () => {
    openings += 1;
    return store;
  });
  return { store, repository, openings: () => openings };
}

describe('StoreSettingsRepository', () => {
  it('reads empty settings before anything is saved', async () => {
    expect(await setup().repository.load()).toEqual(EMPTY_SETTINGS);
  });

  it('gives back what it saved, the token expiry as a date', async () => {
    const { repository } = setup();
    await repository.save(SETTINGS);
    expect(await repository.load()).toEqual(SETTINGS);
  });

  it('writes the file, with the expiry as an ISO string', async () => {
    const { store, repository } = setup();
    await repository.save(SETTINGS);
    expect(store.saved).toEqual({
      [API_ACCESS_KEY]: { ...SETTINGS, igdbToken: { accessToken: 'token', expiresAt: '2027-02-08T12:00:00.000Z' } },
    });
  });

  it('saves and reads settings without token', async () => {
    const { repository } = setup();
    await repository.save({ ...SETTINGS, igdbToken: null });
    expect((await repository.load()).igdbToken).toBeNull();
  });

  it('opens the store once', async () => {
    const { repository, openings } = setup();
    await repository.load();
    await repository.save(SETTINGS);
    await repository.load();
    expect(openings()).toBe(1);
  });

  it('opens the store again after a failed opening', async () => {
    const store = new MemoryStore();
    let attempts = 0;
    const repository = new StoreSettingsRepository(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('store locked');
      return store;
    });
    await expect(repository.load()).rejects.toThrow('store locked');
    expect(await repository.load()).toEqual(EMPTY_SETTINGS);
  });

  it('refuses a damaged file, naming the fields but never their values', async () => {
    const { store, repository } = setup();
    store.values.set(API_ACCESS_KEY, {
      rawgApiKey: 42,
      igdbClientId: 'client-id',
      igdbClientSecret: 'very-secret-value',
      igdbToken: { accessToken: 'secret-token', expiresAt: 'secret-not-a-date' },
    });

    const error = (await repository.load().catch((caught: Error) => caught)) as Error;

    expect(error).toBeInstanceOf(ValidationError);
    expect(error.message).toBe(
      'The settings file settings.json is damaged (apiAccess.rawgApiKey, apiAccess.igdbToken.expiresAt): ' +
        'enter the API keys again in Settings'
    );
  });
});
