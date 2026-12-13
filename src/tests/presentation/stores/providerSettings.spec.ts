/*
 * Provider settings store: the keys as the form edits them, saving, and the connection tests
 */

import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { EN } from '../../../presentation/i18n/en';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { createProviderSettingsStore } from '../../../presentation/stores/providerSettings.svelte';
import { startTestApplication } from '../startedApp';

function setup() {
  const started = startTestApplication();
  const notifications = createNotifications({ logger: started.logger, t: EN });
  const settings = createProviderSettingsStore({ useCases: started.app.useCases, notifications, t: EN });
  return { ...started, notifications, settings };
}

describe('provider settings store', () => {
  it('reads the saved keys, an empty text for a key not entered', async () => {
    const { settings, deps } = setup();
    await deps.settings.save({ ...deps.settings.current(), rawgApiKey: 'rawg-key' });
    expect(settings.loaded).toBe(false);
    await settings.load();
    expect(settings.loaded).toBe(true);
    expect({ ...settings.draft }).toEqual({ rawgApiKey: 'rawg-key', igdbClientId: '', igdbClientSecret: '' });
    expect(settings.dirty).toBe(false);
  });

  it('says what to do with a damaged settings file, logs it as info, and lets the user enter the keys again', async () => {
    const { settings, deps, notifications, logger } = setup();
    deps.settings.breakFile(new ValidationError('The settings file is damaged: rawgApiKey: Expected string'));
    await settings.load();
    expect(settings.loaded).toBe(true);
    expect(notifications.toasts[0]).toMatchObject({
      ...EN.settings.api.damaged,
      detail: 'The settings file is damaged: rawgApiKey: Expected string',
    });
    expect(logger.entries.map((entry) => entry.level)).toEqual(['info']);
    settings.draft.rawgApiKey = 'new-key';
    await expect(settings.save()).resolves.toBe(true);
    expect(deps.settings.current().rawgApiKey).toBe('new-key');
  });

  it('is dirty while the form differs from the saved keys, and saves them trimmed', async () => {
    const { settings, deps, notifications } = setup();
    await settings.load();
    settings.draft.igdbClientId = '  client-id ';
    expect(settings.dirty).toBe(true);
    await expect(settings.save()).resolves.toBe(true);
    expect(deps.settings.current().igdbClientId).toBe('client-id');
    expect(settings.draft.igdbClientId).toBe('client-id');
    expect(settings.dirty).toBe(false);
    expect(notifications.toasts.map((toast) => toast.message)).toEqual([EN.settings.api.saved]);
  });

  it('keeps the form as typed when saving fails, and shows why', async () => {
    const { settings, deps, notifications } = setup();
    await settings.load();
    deps.settings.save = async () => {
      throw new Error('Simulated save failure');
    };
    settings.draft.rawgApiKey = 'typed';
    await expect(settings.save()).resolves.toBe(false);
    expect(settings.draft.rawgApiKey).toBe('typed');
    expect(settings.dirty).toBe(true);
    expect(notifications.toasts[0]?.detail).toBe('Simulated save failure');
  });

  it('tests an API with the saved keys and keeps each result apart', async () => {
    const { settings, deps } = setup();
    deps.igdb.failNext(new ProviderError('igdb', 'invalid_credentials', 'Twitch refused the credentials'));
    const testing = settings.test('rawg');
    expect(settings.tests.rawg).toBe('testing');
    await testing;
    await settings.test('igdb');
    expect(settings.tests).toEqual({
      rawg: { status: 'ok', message: null },
      igdb: { status: 'invalid_credentials', message: 'Twitch refused the credentials' },
    });
  });

  it('forgets the test results once other keys are saved', async () => {
    const { settings } = setup();
    await settings.load();
    await settings.test('rawg');
    settings.draft.rawgApiKey = 'another';
    await settings.save();
    expect(settings.tests).toEqual({ rawg: null, igdb: null });
  });

  it('shows a test that fails for another reason than the API: a bug is not a result', async () => {
    const { settings, deps, notifications } = setup();
    deps.rawg.failNext(new TypeError('x is undefined'));
    await settings.test('rawg');
    expect(settings.tests.rawg).toBeNull();
    expect(notifications.toasts[0]).toMatchObject({ message: EN.errors.unexpected.message, detail: 'x is undefined' });
  });
});
