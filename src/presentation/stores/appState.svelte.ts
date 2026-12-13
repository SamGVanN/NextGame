/*
 * Application state
 * The stores of the interface, built once the application has started, and handed to the pages
 * through a Svelte context.
 */

import { getContext, setContext } from 'svelte';
import type { UseCases } from '../../application/createUseCases';
import type { LinkOpener } from '../../application/ports/LinkOpener';
import type { Logger } from '../../application/ports/Logger';
import type { Dictionary } from '../i18n/Dictionary';
import { createFiltersStore, type FiltersStore } from './filters.svelte';
import { createGamesStore, type GamesStore } from './games.svelte';
import { createNotifications, type Notifications } from './notifications.svelte';
import { createReferenceListsStore, type ReferenceListsStore } from './referenceLists.svelte';

/**
 * What the application gives the interface once started (composition-root.ts)
 * @interface
 */
interface StartedApplication {
  useCases: UseCases;
  logger: Logger;
  /** Opens a page in the browser */
  links: LinkOpener;
}

/**
 * The shared state of the interface
 * @interface
 */
interface AppState {
  useCases: UseCases;
  links: LinkOpener;
  notifications: Notifications;
  games: GamesStore;
  referenceLists: ReferenceListsStore;
  filters: FiltersStore;
}

const APP_STATE_KEY = Symbol('nextgame.appState');

/**
 * Builds the stores on the started application
 * @param app Use cases and logger
 * @param t The dictionary of the interface
 */
function createAppState(app: StartedApplication, t: Dictionary): AppState {
  const notifications = createNotifications({ logger: app.logger, t });
  return {
    useCases: app.useCases,
    links: app.links,
    notifications,
    games: createGamesStore({ useCases: app.useCases, notifications }),
    referenceLists: createReferenceListsStore({ useCases: app.useCases, notifications }),
    filters: createFiltersStore({ useCases: app.useCases }),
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
