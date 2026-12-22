/*
 * Application state
 * The stores of the interface, built once the application has started, and handed to the pages
 * through a Svelte context.
 */

import { getContext, setContext } from 'svelte';
import type { UseCases } from '../../application/createUseCases';
import type { FileDialog } from '../../application/ports/FileDialog';
import type { LinkOpener } from '../../application/ports/LinkOpener';
import type { Logger } from '../../application/ports/Logger';
import type { Dictionary } from '../i18n/Dictionary';
import { createBackupsStore, type BackupsStore } from './backups.svelte';
import { createFiltersStore, type FiltersStore } from './filters.svelte';
import { createGamesStore, type GamesStore } from './games.svelte';
import { createMetadataFill, type MetadataFill } from './metadataFill.svelte';
import { createNotifications, type Notifications } from './notifications.svelte';
import { createProviderSettingsStore, type ProviderSettingsStore } from './providerSettings.svelte';
import { createRankingSortStore, type RankingSortStore } from './rankingSort.svelte';
import { createReferenceListsStore, type ReferenceListsStore } from './referenceLists.svelte';
import { createUpdatesStore, type UpdatesStore } from './updates.svelte';

/**
 * What the application gives the interface once started (composition-root.ts)
 * @interface
 */
interface StartedApplication {
  useCases: UseCases;
  logger: Logger;
  /** Opens a page in the browser */
  links: LinkOpener;
  /** The native dialogs to choose a backup file */
  files: FileDialog;
  /** Version of the application */
  version: string;
  /** Folder of the application data, where the settings are stored */
  dataFolder: string;
}

/**
 * The shared state of the interface
 * @interface
 */
interface AppState {
  useCases: UseCases;
  links: LinkOpener;
  version: string;
  dataFolder: string;
  notifications: Notifications;
  games: GamesStore;
  /** The filling of missing metadata, shared by the Lists page and its windows */
  metadataFill: MetadataFill;
  referenceLists: ReferenceListsStore;
  filters: FiltersStore;
  /** The column the ranking table is sorted by, for the session */
  rankingSort: RankingSortStore;
  providerSettings: ProviderSettingsStore;
  backups: BackupsStore;
  /** Newer versions of NextGame, searched at the start or from Settings */
  updates: UpdatesStore;
}

const APP_STATE_KEY = Symbol('nextgame.appState');

/**
 * Builds the stores on the started application
 * @param app Use cases, logger, links, file dialogs, version and data folder
 * @param t The dictionary of the interface
 * @param now The clock, for the name proposed to an export
 */
function createAppState(app: StartedApplication, t: Dictionary, now: () => Date = () => new Date()): AppState {
  const { useCases } = app;
  const notifications = createNotifications({ logger: app.logger, t });
  const games = createGamesStore({ useCases, notifications });
  const referenceLists = createReferenceListsStore({ useCases, notifications, t });
  const filters = createFiltersStore({ useCases });
  /** After an import or a restore: the criteria may name entries the new library does not have */
  async function reload(): Promise<void> {
    filters.reset();
    await Promise.all([referenceLists.refresh(), games.refresh()]);
  }
  return {
    useCases,
    links: app.links,
    version: app.version,
    dataFolder: app.dataFolder,
    notifications,
    games,
    metadataFill: createMetadataFill({ useCases, games, notifications, logger: app.logger, t }),
    referenceLists,
    filters,
    rankingSort: createRankingSortStore({ useCases }),
    providerSettings: createProviderSettingsStore({ useCases, notifications, t }),
    backups: createBackupsStore({ useCases, files: app.files, notifications, t, reload, now }),
    updates: createUpdatesStore({ useCases, notifications, t }),
  };
}

/** Gives the state to the components below the caller; call it while the component initialises */
function setAppState(state: AppState): void {
  setContext(APP_STATE_KEY, state);
}

/**
 * The state set by a parent component; call it while the component initialises
 * @throws {Error} If no parent has set it: a programming error, not a user one
 */
function getAppState(): AppState {
  const state = getContext<AppState | undefined>(APP_STATE_KEY);
  if (state === undefined) throw new Error('getAppState() called outside the application shell');
  return state;
}

export { APP_STATE_KEY, createAppState, getAppState, setAppState };
export type { AppState, StartedApplication };
