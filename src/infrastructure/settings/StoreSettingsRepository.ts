/*
 * StoreSettingsRepository
 * Settings kept by tauri-plugin-store in <appDataDir>/settings.json (the plugin resolves a
 * relative path against the app data folder). The file is checked with Zod when read.
 */

import { z } from 'zod';
import { EMPTY_SETTINGS, type Settings, type SettingsRepository } from '../../application/ports/SettingsRepository';
import { ValidationError } from '../../domain/errors/ValidationError';

/** Name of the file, in the app data folder */
const SETTINGS_FILE = 'settings.json';

/** Key of the API access in the file */
const API_ACCESS_KEY = 'apiAccess';

/** The part of the plugin's Store this repository uses, so that tests can pass a memory one */
interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  save(): Promise<void>;
}

/** API access as written in the file: the expiry date is an ISO string */
const apiAccessSchema = z.object({
  rawgApiKey: z.string().nullable(),
  igdbClientId: z.string().nullable(),
  igdbClientSecret: z.string().nullable(),
  igdbToken: z
    .object({ accessToken: z.string(), expiresAt: z.iso.datetime() })
    .nullable(),
});

type StoredApiAccess = z.input<typeof apiAccessSchema>;

/**
 * Settings in the store of the plugin
 */
class StoreSettingsRepository implements SettingsRepository {
  private store: Promise<KeyValueStore> | null = null;

  /**
   * @param openStore Opens the store, called once on first use: load(SETTINGS_FILE) of the plugin
   */
  constructor(private readonly openStore: () => Promise<KeyValueStore>) {}

  async load(): Promise<Settings> {
    const stored = await (await this.getStore()).get<unknown>(API_ACCESS_KEY);
    if (stored === undefined) return { ...EMPTY_SETTINGS };
    const result = apiAccessSchema.safeParse(stored);
    if (!result.success) {
      // Paths only: the values may be keys, which never appear in a message
      const fields = result.error.issues.map((issue) => [API_ACCESS_KEY, ...issue.path].map(String).join('.'));
      throw new ValidationError(
        `The settings file ${SETTINGS_FILE} is damaged (${fields.join(', ')}): enter the API keys again in Settings`
      );
    }
    const { igdbToken, ...access } = result.data;
    return {
      ...access,
      igdbToken: igdbToken === null ? null : { accessToken: igdbToken.accessToken, expiresAt: new Date(igdbToken.expiresAt) },
    };
  }

  async save(settings: Settings): Promise<void> {
    const { igdbToken, ...access } = settings;
    const stored: StoredApiAccess = {
      ...access,
      igdbToken: igdbToken === null ? null : { accessToken: igdbToken.accessToken, expiresAt: igdbToken.expiresAt.toISOString() },
    };
    const store = await this.getStore();
    await store.set(API_ACCESS_KEY, stored);
    await store.save();
  }

  /**
   * The store, opened on first use. A failed opening is not kept: the next call tries again.
   */
  private getStore(): Promise<KeyValueStore> {
    if (this.store === null) {
      this.store = this.openStore().catch((error: unknown) => {
        this.store = null;
        throw error;
      });
    }
    return this.store;
  }
}

export { API_ACCESS_KEY, SETTINGS_FILE, StoreSettingsRepository };
export type { KeyValueStore };
