/*
 * Composition root
 * The only place that instantiates the infrastructure and hands it to the rest of the app.
 * Phase 02 version: it only builds the repositories. Phase 06 plugs the use cases in.
 */

import { isTauri } from '@tauri-apps/api/core';
import { createGame } from './domain/entities/Game';
import { createReferenceItem } from './domain/entities/ReferenceItem';
import type { GameRepository } from './domain/ports/GameRepository';
import type { ReferenceListRepository } from './domain/ports/ReferenceListRepository';
import { createManualRank } from './domain/value-objects/ManualRank';
import { DB_URL, createDatabase } from './infrastructure/database/connection';
import { SqliteGameRepository } from './infrastructure/database/repositories/SqliteGameRepository';
import { SqliteReferenceListRepository } from './infrastructure/database/repositories/SqliteReferenceListRepository';
import { genres, platforms, sources } from './infrastructure/database/schema';
import { createTauriSqlDriver } from './infrastructure/database/TauriSqlDriver';

/** Every repository of the application */
interface Repositories {
  games: GameRepository;
  platforms: ReferenceListRepository;
  sources: ReferenceListRepository;
  genres: ReferenceListRepository;
}

/** What the developer console gets in development, to exercise the persistence by hand */
interface DebugHandles extends Repositories {
  createGame: typeof createGame;
  createManualRank: typeof createManualRank;
  createReferenceItem: typeof createReferenceItem;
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
  };
}

/**
 * In development inside Tauri only, exposes the repositories and factories as window.__nextgame.
 * Does nothing in a production build or in a plain browser (no SQL plugin there).
 * A failure to open the database rejects: it is never swallowed.
 */
async function exposeForDebugging(): Promise<void> {
  if (!import.meta.env.DEV || !isTauri()) return;
  const repositories = await createRepositories();
  window.__nextgame = { ...repositories, createGame, createManualRank, createReferenceItem };
  console.info('NextGame (dev): repositories and factories available as window.__nextgame');
}

export { createRepositories, exposeForDebugging };
export type { Repositories };
