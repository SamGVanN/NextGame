/*
 * Updates store: the search by hand, the search at each start when the user turned it on, the
 * installation, and the preference (plan 13)
 */

import { describe, it, expect } from 'vitest';
import { UpdateError } from '../../../application/errors/UpdateError';
import { autoBackupName } from '../../../application/services/autoBackup.service';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { EN } from '../../../presentation/i18n/en';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { SETTINGS_PATH, createUpdatesStore } from '../../../presentation/stores/updates.svelte';
import { NOW } from '../../application/testDependencies';
import { startTestApplication } from '../startedApp';

function setup() {
  const started = startTestApplication();
  const notifications = createNotifications({ logger: started.logger, t: EN });
  const updates = createUpdatesStore({ useCases: started.app.useCases, notifications, t: EN });
  return { ...started, notifications, updates };
}

describe('updates store: search by hand', () => {
  it('says the application is up to date', async () => {
    const { updates } = setup();
    expect(updates.status).toEqual({ state: 'idle' });
    await updates.check();
    expect(updates.status).toEqual({ state: 'upToDate' });
  });

  it('is busy while it searches', async () => {
    const { updates, deps } = setup();
    let finish = () => {};
    deps.updater.hold = new Promise((resolve) => (finish = resolve));
    const searching = updates.check();
    expect(updates.status).toEqual({ state: 'checking' });
    expect(updates.busy).toBe(true);
    finish();
    await searching;
    expect(updates.busy).toBe(false);
  });

  it('gives the newer version', async () => {
    const { updates, deps } = setup();
    deps.updater.offer('0.4.0');
    await updates.check();
    expect(updates.status).toMatchObject({ state: 'available', update: { version: '0.4.0' } });
  });

  it('describes a failure for the page, without a toast, and logs it as info', async () => {
    const { updates, deps, notifications, logger } = setup();
    deps.updater.failCheck(new UpdateError('check', false, 'error sending request'));
    await updates.check();
    expect(updates.status).toMatchObject({ state: 'failed', update: null, error: { ...EN.errors.update.check, detail: 'error sending request' } });
    expect(notifications.toasts).toEqual([]);
    expect(logger.entries.map((entry) => entry.level)).toEqual(['info']);
  });
});

describe('updates store: installation', () => {
  async function available() {
    const setupResult = setup();
    setupResult.deps.updater.offer('0.4.0');
    await setupResult.updates.check();
    return setupResult;
  }

  it('backs up, installs, reports the download, then restarts', async () => {
    const { updates, deps } = await available();
    const seen: unknown[] = [];
    deps.updater.progress = [{ downloaded: 30, total: 60 }];
    const installing = updates.install();
    seen.push(updates.status);
    await installing;
    expect(seen).toEqual([{ state: 'installing', version: '0.4.0', progress: null }]);
    expect(updates.status).toEqual({ state: 'restarting', version: '0.4.0' });
    expect(deps.backups.names()).toEqual([autoBackupName(NOW)]);
    expect(deps.updater.events).toEqual(['check', 'install 0.4.0', 'restart']);
  });

  it('keeps the version after a failed installation, so it can be installed again', async () => {
    const { updates, deps } = await available();
    deps.updater.failInstall(new UpdateError('install', false, 'Failed to install package'));
    await updates.install();
    expect(updates.status).toMatchObject({ state: 'failed', update: { version: '0.4.0' }, error: EN.errors.update.install });
    deps.updater.failInstall(null);
    // The test clock is fixed: the retry would get the same backup name, which is never overwritten
    await deps.backups.delete(autoBackupName(NOW));
    await updates.install();
    expect(updates.status).toEqual({ state: 'restarting', version: '0.4.0' });
  });

  it('installs nothing when the backup fails, and says why', async () => {
    const { updates, deps } = await available();
    deps.backups.failNext('write', new Error('Disk full'));
    await updates.install();
    expect(updates.status).toMatchObject({ state: 'failed', error: { ...EN.errors.unexpected, detail: 'Disk full' } });
    expect(deps.updater.events).toEqual(['check']);
  });

  it('installs nothing before a version is found', async () => {
    const { updates, deps } = setup();
    await updates.install();
    deps.updater.failCheck(new UpdateError('check', false, 'offline'));
    await updates.check();
    await updates.install();
    expect(deps.updater.events).toEqual(['check']);
  });
});

describe('updates store: search at each start', () => {
  it('does not search until the user asks for it', async () => {
    const { updates, deps } = setup();
    await updates.checkOnStart();
    expect(updates.loaded).toBe(true);
    expect(updates.checkAtStartup).toBe(false);
    expect(deps.updater.events).toEqual([]);
  });

  it('announces a newer version in a toast that leads to Settings', async () => {
    const { updates, deps, notifications } = setup();
    await deps.updatePreferences.save({ checkAtStartup: true });
    deps.updater.offer('0.4.0');
    await updates.checkOnStart();
    expect(notifications.toasts).toMatchObject([
      { tone: 'info', message: EN.settings.updates.foundAtStartup('0.4.0'), link: { label: EN.settings.updates.openSettings, href: SETTINGS_PATH } },
    ]);
    expect(updates.status).toMatchObject({ state: 'available' });
  });

  it('says nothing when the application is up to date', async () => {
    const { updates, deps, notifications } = setup();
    await deps.updatePreferences.save({ checkAtStartup: true });
    await updates.checkOnStart();
    expect(deps.updater.events).toEqual(['check']);
    expect(notifications.toasts).toEqual([]);
  });

  it('shows a failure in a toast, logged once', async () => {
    const { updates, deps, notifications, logger } = setup();
    await deps.updatePreferences.save({ checkAtStartup: true });
    deps.updater.failCheck(new UpdateError('check', false, 'offline'));
    await updates.checkOnStart();
    expect(notifications.toasts).toMatchObject([{ tone: 'error', ...EN.errors.update.check, detail: 'offline' }]);
    expect(logger.entries).toHaveLength(1);
  });

  it('says what to do with damaged preferences, and does not search', async () => {
    const { updates, deps, notifications } = setup();
    deps.updatePreferences.breakFile(new ValidationError('updates.checkAtStartup: Expected boolean'));
    await updates.checkOnStart();
    expect(notifications.toasts).toMatchObject([{ tone: 'error', ...EN.settings.updates.damaged }]);
    expect(updates.loaded).toBe(true);
    expect(deps.updater.events).toEqual([]);
  });
});

describe('updates store: preference', () => {
  it('saves the choice', async () => {
    const { updates, deps } = setup();
    await updates.setCheckAtStartup(true);
    expect(updates.checkAtStartup).toBe(true);
    expect(deps.updatePreferences.current()).toEqual({ checkAtStartup: true });
  });

  it('puts the box back when the choice cannot be saved', async () => {
    const { updates, deps, notifications } = setup();
    deps.updatePreferences.save = () => Promise.reject(new Error('store locked'));
    await updates.setCheckAtStartup(true);
    expect(updates.checkAtStartup).toBe(false);
    expect(notifications.toasts).toMatchObject([{ tone: 'error', detail: 'store locked' }]);
  });
});
