/*
 * Use case dependencies
 * What every use case receives: the ports (data, backups, settings, APIs, updates), the clock and the id
 * generator.
 * The composition root (phase 06) builds them; the tests pass in-memory fakes.
 */

import type { BackupStorage } from '../domain/ports/BackupStorage';
import type { DataSnapshotRepository } from '../domain/ports/DataSnapshotRepository';
import type { GameMetadataProvider } from '../domain/ports/GameMetadataProvider';
import type { GameRepository } from '../domain/ports/GameRepository';
import type { ReferenceListRepository } from '../domain/ports/ReferenceListRepository';
import type { BackupFile } from './ports/BackupFile';
import type { SettingsRepository } from './ports/SettingsRepository';
import type { UpdateChecker } from './ports/UpdateChecker';
import type { UpdatePreferencesRepository } from './ports/UpdatePreferencesRepository';

/** The three user-managed lists, named like their repositories below */
const REFERENCE_LIST_NAMES = ['platforms', 'sources', 'genres'] as const;

type ReferenceListName = (typeof REFERENCE_LIST_NAMES)[number];

/**
 * Ports and services shared by the use cases
 * @interface
 */
interface UseCaseDependencies {
  games: GameRepository;
  platforms: ReferenceListRepository;
  sources: ReferenceListRepository;
  genres: ReferenceListRepository;
  /** The whole library at once, for export, import and restore */
  snapshots: DataSnapshotRepository;
  /** Automatic backups, in the backups folder of the application */
  backups: BackupStorage;
  /** Backup files chosen by the user */
  backupFile: BackupFile;
  /** Access to the APIs */
  settings: SettingsRepository;
  /** RAWG: search and addition of games */
  rawg: GameMetadataProvider;
  /** IGDB: manual complement of a game */
  igdb: GameMetadataProvider;
  /** Newer versions of NextGame, from its GitHub releases */
  updater: UpdateChecker;
  /** Whether a newer version is looked for at each start */
  updatePreferences: UpdatePreferencesRepository;
  /** Current date, written in createdAt and updatedAt */
  now: () => Date;
  /** New UUID v4, for a new game or list entry */
  newId: () => string;
}

export { REFERENCE_LIST_NAMES };
export type { ReferenceListName, UseCaseDependencies };
