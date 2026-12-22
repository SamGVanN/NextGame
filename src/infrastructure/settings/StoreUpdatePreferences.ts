/*
 * StoreUpdatePreferences
 * The update preferences, in <appDataDir>/settings.json under their own key, next to the API
 * access (StoreSettingsRepository): damaged preferences never make the API keys unreadable, and
 * the other way round. Checked with Zod when read.
 */

import { z } from 'zod';
import {
  DEFAULT_UPDATE_PREFERENCES,
  type UpdatePreferences,
  type UpdatePreferencesRepository,
} from '../../application/ports/UpdatePreferencesRepository';
import { ValidationError } from '../../domain/errors/ValidationError';
import { SETTINGS_FILE, type KeyValueStore } from './StoreSettingsRepository';

/** Key of the update preferences in the file */
const UPDATES_KEY = 'updates';

const updatesSchema = z.object({ checkAtStartup: z.boolean() });

/**
 * Update preferences in the store of the plugin
 */
class StoreUpdatePreferences implements UpdatePreferencesRepository {
  /**
   * @param openStore Opens the store of settings.json, the same one as StoreSettingsRepository
   *   (shareStore): two stores on one file would each write their own copy
   */
  constructor(private readonly openStore: () => Promise<KeyValueStore>) {}

  async load(): Promise<UpdatePreferences> {
    const stored = await (await this.openStore()).get<unknown>(UPDATES_KEY);
    if (stored === undefined) return { ...DEFAULT_UPDATE_PREFERENCES };
    const result = updatesSchema.safeParse(stored);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => [UPDATES_KEY, ...issue.path].map(String).join('.'));
      throw new ValidationError(
        `The settings file ${SETTINGS_FILE} is damaged (${fields.join(', ')}): choose again whether NextGame looks for updates when it starts`
      );
    }
    return { checkAtStartup: result.data.checkAtStartup };
  }

  async save(preferences: UpdatePreferences): Promise<void> {
    const store = await this.openStore();
    await store.set(UPDATES_KEY, { checkAtStartup: preferences.checkAtStartup });
    await store.save();
  }
}

/**
 * Opens a store once, for every repository of the same file. A failed opening is not kept: the
 * next call tries again.
 * @param openStore Opens the store: load(SETTINGS_FILE) of the plugin
 */
function shareStore(openStore: () => Promise<KeyValueStore>): () => Promise<KeyValueStore> {
  let opening: Promise<KeyValueStore> | null = null;
  return () => {
    opening ??= openStore().catch((error: unknown) => {
      opening = null;
      throw error;
    });
    return opening;
  };
}

export { StoreUpdatePreferences, UPDATES_KEY, shareStore };
