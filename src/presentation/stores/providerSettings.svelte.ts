/*
 * Provider settings
 * The access keys of RAWG and IGDB as the settings page edits them, and the result of the last
 * connection test of each API. The test uses the saved keys: it waits until the changes are saved.
 */

import type { UseCases } from '../../application/createUseCases';
import type { ProviderSettings } from '../../application/use-cases/providerSettings.useCase';
import type { ConnectionTestResult } from '../../application/use-cases/testProviderConnection.useCase';
import type { MetadataProviderId } from '../../domain/types/GameMetadata';
import type { Dictionary } from '../i18n/Dictionary';
import type { Notifications } from './notifications.svelte';

/**
 * Dependencies of the provider settings store
 * @interface
 */
interface ProviderSettingsDeps {
  useCases: Pick<UseCases, 'getProviderSettings' | 'saveProviderSettings' | 'testProviderConnection'>;
  notifications: Notifications;
  t: Dictionary;
}

/** The keys as the form edits them: an empty text when not entered */
type ProviderKeys = Record<keyof ProviderSettings, string>;

/** Where the test of an API stands: not run, running, or its result */
type ConnectionTest = null | 'testing' | ConnectionTestResult;

const NO_KEYS: ProviderKeys = { rawgApiKey: '', igdbClientId: '', igdbClientSecret: '' };

/** The saved settings as the form shows them */
function toKeys(settings: ProviderSettings): ProviderKeys {
  return {
    rawgApiKey: settings.rawgApiKey ?? '',
    igdbClientId: settings.igdbClientId ?? '',
    igdbClientSecret: settings.igdbClientSecret ?? '',
  };
}

/**
 * Builds the provider settings store
 * @param deps Use cases, notifications and dictionary
 */
function createProviderSettingsStore(deps: ProviderSettingsDeps) {
  const { useCases, notifications, t } = deps;
  let saved = $state.raw<ProviderKeys>(NO_KEYS);
  const draft = $state<ProviderKeys>({ ...NO_KEYS });
  let loaded = $state(false);
  let tests = $state.raw<Record<MetadataProviderId, ConnectionTest>>({ rawg: null, igdb: null });

  /** Shows saved keys in the form */
  function show(keys: ProviderKeys): void {
    saved = keys;
    Object.assign(draft, keys);
  }

  return {
    /** The keys being edited: bind the fields to them */
    draft,
    /** False until the saved keys have been read (or could not be) */
    get loaded(): boolean {
      return loaded;
    },
    /** True if the form differs from the saved keys */
    get dirty(): boolean {
      return (Object.keys(saved) as (keyof ProviderKeys)[]).some((key) => draft[key] !== saved[key]);
    },
    /** Where the test of each API stands */
    get tests(): Readonly<Record<MetadataProviderId, ConnectionTest>> {
      return tests;
    },
    /**
     * Reads the saved keys. A damaged settings file is shown with what to do: the form stays
     * empty, and saving replaces the file.
     */
    async load(): Promise<void> {
      const read = await notifications.attempt(() => useCases.getProviderSettings(), t.settings.api.damaged);
      if (read.ok) show(toKeys(read.value));
      loaded = true;
    },
    /** Saves the form; the previous test results no longer apply */
    async save(): Promise<boolean> {
      const outcome = await notifications.attempt(() => useCases.saveProviderSettings({ ...draft }));
      if (outcome.ok) {
        show(toKeys(outcome.value));
        tests = { rawg: null, igdb: null };
        notifications.success(t.settings.api.saved);
      }
      return outcome.ok;
    },
    /**
     * Tests the saved keys of an API with a real search
     * @param provider The API
     */
    async test(provider: MetadataProviderId): Promise<void> {
      tests = { ...tests, [provider]: 'testing' };
      // An API failure is a result; anything else is a bug, shown in a toast
      const outcome = await notifications.attempt(() => useCases.testProviderConnection({ provider }));
      tests = { ...tests, [provider]: outcome.ok ? outcome.value : null };
    },
  };
}

type ProviderSettingsStore = ReturnType<typeof createProviderSettingsStore>;

export { createProviderSettingsStore };
export type { ConnectionTest, ProviderKeys, ProviderSettingsStore };
