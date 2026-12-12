/*
 * Composition root
 * The only place that instantiates the infrastructure and hands it to the rest of the app.
 * Phase 02 to 05 version: it builds the repositories, the backup adapters, the settings and the
 * API adapters, and exposes them in development. Phase 06 plugs the use cases into the interface.
 */

import { getVersion } from '@tauri-apps/api/app';
import { isTauri } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';
import { fetch } from '@tauri-apps/plugin-http';
import { load } from '@tauri-apps/plugin-store';
import { createUseCases, type UseCases } from './application/createUseCases';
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

/** Every repository of the application */
interface Repositories {
  games: GameRepository;
  platforms: ReferenceListRepository;
  sources: ReferenceListRepository;
  genres: ReferenceListRepository;
  snapshots: DataSnapshotRepository;
}

/** The backup use cases, the only ones exposed before the interface exists (phase 04) */
type BackupUseCases = Pick<UseCases, 'exportBackup' | 'importBackup' | 'listAutoBackups' | 'restoreAutoBackup'>;

/** The metadata and settings use cases, exposed before the interface exists (phase 05) */
type MetadataUseCases = Pick<
  UseCases,
  | 'searchMetadata'
  | 'searchIgdbMetadata'
  | 'applyMetadata'
  | 'getProviderSettings'
  | 'saveProviderSettings'
  | 'testProviderConnection'
>;

/** What the developer console gets in development, to exercise persistence and backups by hand */
interface DebugHandles extends Repositories {
  createGame: typeof createGame;
  createManualRank: typeof createManualRank;
  createReferenceItem: typeof createReferenceItem;
  backups: BackupUseCases;
  metadata: MetadataUseCases;
  /** The native dialogs, to pick the file of an export or an import */
  dialog: { open: typeof open; save: typeof save };
}

declare global {
  interface Window {
    __nextgame?: DebugHandles;
  }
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
 * Builds the use cases on the real repositories, backup adapters, settings, APIs, clock and id
 * generator
 * @param repositories The repositories, from createRepositories()
 */
async function createApplication(repositories: Repositories): Promise<UseCases> {
  const now = () => new Date();
  const meta = { appVersion: await getVersion(), now };
  const settings = new StoreSettingsRepository(() => load(SETTINGS_FILE, { autoSave: false }));
  const logger = new ConsoleLogger();
  return createUseCases({
    ...repositories,
    backups: new FsBackupStorage(meta),
    backupFile: new FsBackupFile(meta),
    settings,
    rawg: new RawgProvider({ fetch, settings, logger }),
    igdb: new IgdbProvider({ fetch, settings, logger, now }),
    now,
    newId: () => crypto.randomUUID(),
  });
}

/**
 * In development inside Tauri only, exposes the repositories, factories, backup and metadata use
 * cases and dialogs as window.__nextgame. Does nothing in a production build or in a plain browser
 * (no Tauri plugin there). A failure to open the database rejects: it is never swallowed.
 */
async function exposeForDebugging(): Promise<void> {
  if (!import.meta.env.DEV || !isTauri()) return;
  const repositories = await createRepositories();
  const useCases = await createApplication(repositories);
  const { exportBackup, importBackup, listAutoBackups, restoreAutoBackup } = useCases;
  const { searchMetadata, searchIgdbMetadata, applyMetadata } = useCases;
  const { getProviderSettings, saveProviderSettings, testProviderConnection } = useCases;
  window.__nextgame = {
    ...repositories,
    createGame,
    createManualRank,
    createReferenceItem,
    backups: { exportBackup, importBackup, listAutoBackups, restoreAutoBackup },
    metadata: {
      searchMetadata,
      searchIgdbMetadata,
      applyMetadata,
      getProviderSettings,
      saveProviderSettings,
      testProviderConnection,
    },
    dialog: { open, save },
  };
  console.info('NextGame (dev): repositories, factories, backups, metadata and dialog available as window.__nextgame');
}

export { createApplication, createRepositories, exposeForDebugging };
export type { Repositories };
