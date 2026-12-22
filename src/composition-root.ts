/*
 * Composition root
 * The only place that instantiates the infrastructure and hands it to the rest of the app.
 * startApplication() opens the database, builds the use cases on the real adapters and gives them
 * to the interface (src/routes/+layout.svelte). In development it also exposes them in the console.
 */

import { getVersion } from '@tauri-apps/api/app';
import { isTauri } from '@tauri-apps/api/core';
import { appDataDir } from '@tauri-apps/api/path';
import { open, save } from '@tauri-apps/plugin-dialog';
import { fetch } from '@tauri-apps/plugin-http';
import { openUrl } from '@tauri-apps/plugin-opener';
import { relaunch } from '@tauri-apps/plugin-process';
import { load } from '@tauri-apps/plugin-store';
import { check } from '@tauri-apps/plugin-updater';
import { createUseCases, type UseCases } from './application/createUseCases';
import type { FileDialog } from './application/ports/FileDialog';
import type { LinkOpener } from './application/ports/LinkOpener';
import type { Logger } from './application/ports/Logger';
import { createGame } from './domain/entities/Game';
import { createReferenceItem } from './domain/entities/ReferenceItem';
import { IgdbProvider } from './infrastructure/api/igdb/IgdbProvider';
import { RawgProvider } from './infrastructure/api/rawg/RawgProvider';
import type { DataSnapshotRepository } from './domain/ports/DataSnapshotRepository';
import type { GameRepository } from './domain/ports/GameRepository';
import type { ReferenceListRepository } from './domain/ports/ReferenceListRepository';
import { createManualRank } from './domain/value-objects/ManualRank';
import { DB_URL, createDatabase } from './infrastructure/database/connection';
import { SqliteDataSnapshotRepository } from './infrastructure/database/repositories/SqliteDataSnapshotRepository';
import { SqliteGameRepository } from './infrastructure/database/repositories/SqliteGameRepository';
import { SqliteReferenceListRepository } from './infrastructure/database/repositories/SqliteReferenceListRepository';
import { genres, platforms, sources } from './infrastructure/database/schema';
import { createTauriSqlDriver } from './infrastructure/database/TauriSqlDriver';
import { FsBackupFile } from './infrastructure/filesystem/FsBackupFile';
import { FsBackupStorage } from './infrastructure/filesystem/FsBackupStorage';
import { ConsoleLogger } from './infrastructure/logging/ConsoleLogger';
import { SETTINGS_FILE, StoreSettingsRepository } from './infrastructure/settings/StoreSettingsRepository';
import { StoreUpdatePreferences, shareStore } from './infrastructure/settings/StoreUpdatePreferences';
import { createTauriFileDialog } from './infrastructure/tauri/TauriFileDialog';
import { createTauriLinkOpener } from './infrastructure/tauri/TauriLinkOpener';
import { createTauriUpdateChecker } from './infrastructure/updater/TauriUpdateChecker';

/** Every repository of the application */
interface Repositories {
  games: GameRepository;
  platforms: ReferenceListRepository;
  sources: ReferenceListRepository;
  genres: ReferenceListRepository;
  snapshots: DataSnapshotRepository;
}

/**
 * What the interface receives once the application has started
 * @interface
 */
interface Application {
  useCases: UseCases;
  /** The log of the application, for the errors the interface shows */
  logger: Logger;
  /** Opens the pages the interface links to (RAWG, Twitch) in the browser */
  links: LinkOpener;
  /** The native dialogs to choose the file of an export or an import */
  files: FileDialog;
  /** Version of the application, from tauri.conf.json */
  version: string;
  /** Folder of the application data: database, settings, backups */
  dataFolder: string;
}

/** What the developer console gets in development, to exercise the application by hand */
interface DebugHandles extends Repositories {
  createGame: typeof createGame;
  createManualRank: typeof createManualRank;
  createReferenceItem: typeof createReferenceItem;
  useCases: UseCases;
  /** The native dialogs, to pick the file of an export or an import */
  dialog: { open: typeof open; save: typeof save };
}

declare global {
  interface Window {
    __nextgame?: DebugHandles;
  }
}

/**
 * Tells whether the page runs inside the NextGame window. In a plain browser (npm run dev) the
 * Tauri plugins do not exist and the application cannot start.
 */
function isDesktopApp(): boolean {
  return isTauri();
}

/**
 * Opens the database (pending migrations are applied at this point) and builds the repositories
 */
async function createRepositories(): Promise<Repositories> {
  const db = createDatabase(await createTauriSqlDriver(DB_URL));
  return {
    games: new SqliteGameRepository(db),
    platforms: new SqliteReferenceListRepository(db, platforms),
    sources: new SqliteReferenceListRepository(db, sources),
    genres: new SqliteReferenceListRepository(db, genres),
    snapshots: new SqliteDataSnapshotRepository(db),
  };
}

/**
 * Builds the use cases on the real repositories, backup adapters, settings, APIs, updater, clock
 * and id generator
 * @param repositories The repositories, from createRepositories()
 * @param logger The log of the application
 * @param appVersion Version of the application, written in the backups
 */
function createUseCasesOn(repositories: Repositories, logger: Logger, appVersion: string): UseCases {
  const now = () => new Date();
  const meta = { appVersion, now };
  // One store for settings.json: the API access and the update preferences are two keys of it
  const settingsStore = shareStore(() => load(SETTINGS_FILE, { autoSave: false }));
  const settings = new StoreSettingsRepository(settingsStore);
  return createUseCases({
    ...repositories,
    backups: new FsBackupStorage(meta),
    backupFile: new FsBackupFile(meta),
    settings,
    rawg: new RawgProvider({ fetch, settings, logger }),
    igdb: new IgdbProvider({ fetch, settings, logger, now }),
    updater: createTauriUpdateChecker({ check: () => check(), relaunch }),
    updatePreferences: new StoreUpdatePreferences(settingsStore),
    now,
    newId: () => crypto.randomUUID(),
  });
}

/**
 * In development only, exposes the repositories, factories, use cases and dialogs as
 * window.__nextgame, on the same database connection as the interface
 */
function exposeForDebugging(repositories: Repositories, useCases: UseCases): void {
  if (!import.meta.env.DEV) return;
  window.__nextgame = {
    ...repositories,
    createGame,
    createManualRank,
    createReferenceItem,
    useCases,
    dialog: { open, save },
  };
  console.info('NextGame (dev): repositories, factories, use cases and dialogs available as window.__nextgame');
}

/**
 * Starts the application: opens the database and builds the use cases. A failure is logged, then
 * rejected for the interface to show it: it is never swallowed.
 * @throws {Error} If the database cannot be opened or migrated, or a plugin is missing
 */
async function startApplication(): Promise<Application> {
  const logger = new ConsoleLogger();
  try {
    const repositories = await createRepositories();
    const version = await getVersion();
    const useCases = createUseCasesOn(repositories, logger, version);
    exposeForDebugging(repositories, useCases);
    return {
      useCases,
      logger,
      links: createTauriLinkOpener(openUrl),
      files: createTauriFileDialog({ open, save }),
      version,
      dataFolder: await appDataDir(),
    };
  } catch (error) {
    logger.error(`Startup failed: ${error instanceof Error ? error.message : String(error)}`);
    throw error;
  }
}

export { isDesktopApp, startApplication };
export type { Application };
