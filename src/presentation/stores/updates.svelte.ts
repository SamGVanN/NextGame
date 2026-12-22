/*
 * Updates
 * The search for a newer version of NextGame, by hand from Settings or at each start when the
 * user turned it on, and its installation (plan 13). Kept for the whole session: a version found
 * at the start is ready to install in Settings.
 */

import type { UseCases } from '../../application/createUseCases';
import type { AvailableUpdate, DownloadProgress } from '../../application/ports/UpdateChecker';
import type { DescribedError } from '../errors/describeError';
import type { Dictionary } from '../i18n/Dictionary';
import type { Notifications } from './notifications.svelte';

/** Where the Settings page leads */
const SETTINGS_PATH = '/settings';

/**
 * Dependencies of the updates store
 * @interface
 */
interface UpdatesDeps {
  useCases: Pick<UseCases, 'checkForUpdate' | 'installUpdate' | 'getUpdatePreferences' | 'saveUpdatePreferences'>;
  notifications: Notifications;
  t: Dictionary;
}

/** Where the update stands */
type UpdateStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'upToDate' }
  | { state: 'available'; update: AvailableUpdate }
  | { state: 'installing'; version: string; progress: DownloadProgress | null }
  /** Installed: the application is restarting */
  | { state: 'restarting'; version: string }
  /** The search or the installation failed; the version found, if any, can be installed again */
  | { state: 'failed'; error: DescribedError; update: AvailableUpdate | null };

/**
 * Builds the updates store
 * @param deps Use cases, notifications and dictionary
 */
function createUpdatesStore(deps: UpdatesDeps) {
  const { useCases, notifications, t } = deps;
  let status = $state.raw<UpdateStatus>({ state: 'idle' });
  let checkAtStartup = $state(false);
  let loaded = $state(false);

  /** Reads the preferences; damaged ones are shown with what to do, and count as off */
  async function load(): Promise<boolean> {
    const read = await notifications.attempt(() => useCases.getUpdatePreferences(), t.settings.updates.damaged);
    if (read.ok) checkAtStartup = read.value.checkAtStartup;
    loaded = true;
    return read.ok;
  }

  /** Looks for a newer version; the result is in the status, a failure is logged */
  async function search(): Promise<void> {
    status = { state: 'checking' };
    try {
      const update = await useCases.checkForUpdate();
      status = update === null ? { state: 'upToDate' } : { state: 'available', update };
    } catch (caught) {
      status = { state: 'failed', error: notifications.report(caught), update: null };
    }
  }

  return {
    get status(): UpdateStatus {
      return status;
    },
    /** True once the preferences have been read (or could not be) */
    get loaded(): boolean {
      return loaded;
    },
    /** Whether a newer version is looked for at each start */
    get checkAtStartup(): boolean {
      return checkAtStartup;
    },
    /** True while a search or an installation runs */
    get busy(): boolean {
      return status.state === 'checking' || status.state === 'installing' || status.state === 'restarting';
    },
    load,
    /**
     * Saves whether to look for a newer version at each start; a failure leaves the box as it was
     * @param value The new choice
     */
    async setCheckAtStartup(value: boolean): Promise<void> {
      const previous = checkAtStartup;
      checkAtStartup = value;
      const saved = await notifications.attempt(() => useCases.saveUpdatePreferences({ checkAtStartup: value }));
      if (!saved.ok) checkAtStartup = previous;
    },
    /** The "Check for updates" button: the result is shown in Settings */
    check: search,
    /**
     * At the start of the application: looks for a newer version if the user asked for it. A
     * version found, like a failure, is shown in a toast that does not block anything.
     */
    async checkOnStart(): Promise<void> {
      if (!(await load()) || !checkAtStartup) return;
      await search();
      const found = status;
      if (found.state === 'failed') notifications.show(found.error);
      else if (found.state === 'available') {
        notifications.notice(t.settings.updates.foundAtStartup(found.update.version), {
          label: t.settings.updates.openSettings,
          href: SETTINGS_PATH,
        });
      }
    },
    /**
     * Installs the version found, after an automatic backup, then restarts. A failure is shown in
     * Settings, and the version can be installed again.
     */
    async install(): Promise<void> {
      const update = status.state === 'available' || status.state === 'failed' ? status.update : null;
      if (update === null) return;
      status = { state: 'installing', version: update.version, progress: null };
      try {
        await useCases.installUpdate(update, (progress) => {
          status = { state: 'installing', version: update.version, progress };
        });
        status = { state: 'restarting', version: update.version };
      } catch (caught) {
        status = { state: 'failed', error: notifications.report(caught), update };
      }
    },
  };
}

type UpdatesStore = ReturnType<typeof createUpdatesStore>;

export { SETTINGS_PATH, createUpdatesStore };
export type { UpdateStatus, UpdatesStore };
