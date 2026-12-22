/*
 * Test helper: use case dependencies on in-memory fakes, a fixed clock and predictable ids
 * Not a spec file: shared by the application tests.
 */

import type { CreateGameParams, Game } from '../../domain/entities/Game';
import { createReferenceItem, type ReferenceItem } from '../../domain/entities/ReferenceItem';
import type { UseCaseDependencies } from '../../application/dependencies';
import { GENRE_ACTION, GENRE_RPG, PLATFORM_PC, SOURCE_STEAM, makeGame, rank } from '../domain/gameFactory';
import { InMemoryBackupFile } from '../fakes/InMemoryBackupFile';
import { InMemoryBackupStorage } from '../fakes/InMemoryBackupStorage';
import { InMemoryDataSnapshotRepository } from '../fakes/InMemoryDataSnapshotRepository';
import { InMemoryGameRepository } from '../fakes/InMemoryGameRepository';
import { FakeMetadataProvider } from '../fakes/FakeMetadataProvider';
import { InMemoryReferenceListRepository } from '../fakes/InMemoryReferenceListRepository';
import { InMemorySettingsRepository } from '../fakes/InMemorySettingsRepository';
import { FakeUpdateChecker } from '../fakes/FakeUpdateChecker';
import { InMemoryUpdatePreferences } from '../fakes/InMemoryUpdatePreferences';

/** Date returned by the clock of the tests */
const NOW = new Date('2026-12-12T12:00:00Z');

/** Date of the games built before the use case runs */
const BEFORE = new Date('2026-01-01T00:00:00Z');

/** Archived entries of each list */
const PLATFORM_ARCHIVED = 'a0000000-0000-4000-8000-000000000001';
const SOURCE_ARCHIVED = 'a0000000-0000-4000-8000-000000000002';
const GENRE_ARCHIVED = 'a0000000-0000-4000-8000-000000000003';

/** Another active platform */
const PLATFORM_SWITCH = 'b0000000-0000-4000-8000-000000000001';

/**
 * Readable fixed UUID v4 for test game or entry n
 * @param n Number, up to 12 digits
 */
function testId(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

/** Id given by newId() for its n-th call */
function generatedId(n: number): string {
  return `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

/** Builds a list entry */
function entry(id: string, label: string, sortOrder: number, archived = false): ReferenceItem {
  return createReferenceItem({ id, label, sortOrder, archived });
}

/**
 * A stored game with a stable id, a readable title and an old modification date
 * @param n Game number, gives its id and title
 * @param overrides Fields to change
 */
function storedGame(n: number, overrides: Partial<CreateGameParams> = {}): Game {
  return makeGame({ id: testId(n), title: `Game ${n}`, createdAt: BEFORE, updatedAt: BEFORE, ...overrides });
}

/** Owned games 1, 2, 3 ranked 1, 2, 3; wish-list games 11, 12 ranked 1, 2; finished game 20 */
function collection(): Game[] {
  return [
    storedGame(1, { manualRank: rank(1), sourceId: SOURCE_STEAM }),
    storedGame(2, { manualRank: rank(2) }),
    storedGame(3, { manualRank: rank(3) }),
    storedGame(11, { owned: false, manualRank: rank(1) }),
    storedGame(12, { owned: false, manualRank: rank(2) }),
    storedGame(20, { status: 'finished', manualRank: null }),
  ];
}

/**
 * Ids of one list ordered by rank, ranked games only
 * @param games All games
 * @param owned The list
 */
function rankedIds(games: readonly Game[], owned: boolean): string[] {
  return games
    .filter((game) => game.owned === owned && game.manualRank !== null)
    .sort((a, b) => (a.manualRank ?? 0) - (b.manualRank ?? 0))
    .map((game) => game.id);
}

/** Dependencies whose repositories are the fakes, so tests can look into them or make them fail */
interface TestDependencies extends UseCaseDependencies {
  games: InMemoryGameRepository;
  platforms: InMemoryReferenceListRepository;
  sources: InMemoryReferenceListRepository;
  genres: InMemoryReferenceListRepository;
  snapshots: InMemoryDataSnapshotRepository;
  backups: InMemoryBackupStorage;
  backupFile: InMemoryBackupFile;
  settings: InMemorySettingsRepository;
  rawg: FakeMetadataProvider;
  igdb: FakeMetadataProvider;
  updater: FakeUpdateChecker;
  updatePreferences: InMemoryUpdatePreferences;
}

/**
 * Dependencies with the given games and small reference lists: PC, Switch and an archived
 * platform; Steam and an archived source; RPG, Action and an archived genre
 * @param games Games already stored
 */
function createTestDependencies(games: readonly Game[] = []): TestDependencies {
  let calls = 0;
  const repositories = {
    games: new InMemoryGameRepository(games),
    platforms: new InMemoryReferenceListRepository([
      entry(PLATFORM_PC, 'PC', 0),
      entry(PLATFORM_SWITCH, 'Switch', 1),
      entry(PLATFORM_ARCHIVED, 'Dreamcast', 2, true),
    ]),
    sources: new InMemoryReferenceListRepository([
      entry(SOURCE_STEAM, 'Steam', 0),
      entry(SOURCE_ARCHIVED, 'Origin', 1, true),
    ]),
    genres: new InMemoryReferenceListRepository([
      entry(GENRE_RPG, 'RPG', 0),
      entry(GENRE_ACTION, 'Action', 1),
      entry(GENRE_ARCHIVED, 'Zombies', 2, true),
    ]),
  };
  const now = () => NOW;
  return {
    ...repositories,
    snapshots: new InMemoryDataSnapshotRepository(repositories),
    backups: new InMemoryBackupStorage(now),
    backupFile: new InMemoryBackupFile(),
    settings: new InMemorySettingsRepository(),
    rawg: new FakeMetadataProvider('rawg'),
    igdb: new FakeMetadataProvider('igdb'),
    updater: new FakeUpdateChecker(),
    updatePreferences: new InMemoryUpdatePreferences(),
    now,
    newId: () => generatedId(++calls),
  };
}

export {
  BEFORE,
  GENRE_ARCHIVED,
  NOW,
  PLATFORM_ARCHIVED,
  PLATFORM_SWITCH,
  SOURCE_ARCHIVED,
  collection,
  createTestDependencies,
  generatedId,
  rankedIds,
  storedGame,
  testId,
};
export type { TestDependencies };
