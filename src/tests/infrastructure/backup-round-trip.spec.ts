/*
 * Backups from end to end: the use cases on real SQLite (better-sqlite3), the real file format
 * and the real fs adapters, only tauri-plugin-fs being replaced by an in-memory disk.
 * Acceptance criteria of phase 04: round trip, invalid files refused without any change.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@tauri-apps/plugin-fs', () => import('../helpers/memoryDisk'));

import { createUseCases } from '../../application/createUseCases';
import { autoBackupName } from '../../application/services/autoBackup.service';
import { ValidationError } from '../../domain/errors/ValidationError';
import { createDatabase } from '../../infrastructure/database/connection';
import { SqliteDataSnapshotRepository } from '../../infrastructure/database/repositories/SqliteDataSnapshotRepository';
import { SqliteGameRepository } from '../../infrastructure/database/repositories/SqliteGameRepository';
import { SqliteReferenceListRepository } from '../../infrastructure/database/repositories/SqliteReferenceListRepository';
import { genres, platforms, sources } from '../../infrastructure/database/schema';
import { FsBackupFile } from '../../infrastructure/filesystem/FsBackupFile';
import { FsBackupStorage } from '../../infrastructure/filesystem/FsBackupStorage';
import { serializeBackup } from '../../infrastructure/backup/backupSchema';
import { disk } from '../helpers/memoryDisk';
import { fullLibrary } from '../helpers/library';
import { FakeMetadataProvider } from '../fakes/FakeMetadataProvider';
import { InMemorySettingsRepository } from '../fakes/InMemorySettingsRepository';
import { FakeUpdateChecker } from '../fakes/FakeUpdateChecker';
import { InMemoryUpdatePreferences } from '../fakes/InMemoryUpdatePreferences';
import { createTestDriver } from './betterSqliteDriver';

const NOW = new Date('2026-12-12T12:00:00.000Z');
const EXPORT = 'D:/Sauvegardes/nextgame.json';

/**
 * The application on a new database (seeded lists, no game), as the composition root builds it
 * @param clock Its clock, which a test can move forward
 */
function application(clock = { now: NOW }) {
  const db = createDatabase(createTestDriver().driver);
  const now = () => clock.now;
  const meta = { appVersion: '0.1.0', now };
  const deps = {
    games: new SqliteGameRepository(db),
    platforms: new SqliteReferenceListRepository(db, platforms),
    sources: new SqliteReferenceListRepository(db, sources),
    genres: new SqliteReferenceListRepository(db, genres),
    snapshots: new SqliteDataSnapshotRepository(db),
    backups: new FsBackupStorage(meta),
    backupFile: new FsBackupFile(meta),
    // Not used by the backups
    settings: new InMemorySettingsRepository(),
    rawg: new FakeMetadataProvider('rawg'),
    igdb: new FakeMetadataProvider('igdb'),
    updater: new FakeUpdateChecker(),
    updatePreferences: new InMemoryUpdatePreferences(),
    now,
    newId: () => crypto.randomUUID(),
  };
  return { deps, useCases: createUseCases(deps) };
}

beforeEach(() => disk.reset());

describe('export then import', () => {
  it('gives back exactly the same data, lists and archived entries included', async () => {
    const source = application();
    await source.deps.snapshots.replaceAll(fullLibrary());
    await source.useCases.exportBackup({ destination: EXPORT });

    const target = application();
    await target.useCases.addGame({
      title: 'Lost on import', owned: true, platformId: (await target.deps.platforms.findAll({ includeArchived: false }))[0]!.id,
      status: 'todo', releaseState: 'released',
    });
    await target.useCases.importBackup({ source: EXPORT });

    expect(await target.deps.snapshots.readAll()).toEqual(await source.deps.snapshots.readAll());
    const restoredLists = await target.useCases.listReferenceItems({ list: 'platforms', includeArchived: true });
    expect(restoredLists.filter((entry) => entry.archived).map((entry) => entry.label)).toEqual(['Amiga']);
  });

  it('keeps the replaced library in an automatic backup, which restores it', async () => {
    const clock = { now: NOW };
    const app = application(clock);
    disk.files.set(EXPORT, { content: serializeBackup(fullLibrary(), { appVersion: '0.1.0', exportedAt: NOW }), mtime: NOW });
    const before = await app.deps.snapshots.readAll();

    const { autoBackup } = await app.useCases.importBackup({ source: EXPORT });
    expect(autoBackup).toBe(autoBackupName(NOW));
    expect((await app.useCases.listAutoBackups()).map((entry) => [entry.name, entry.gameCount])).toEqual([[autoBackup, 0]]);

    clock.now = new Date(NOW.getTime() + 60_000);
    await app.useCases.restoreAutoBackup({ name: autoBackup });
    expect(await app.deps.snapshots.readAll()).toEqual(before);
  });

  it('never overwrites an automatic backup: a second replacement in the same second is refused', async () => {
    const app = application();
    disk.files.set(EXPORT, { content: serializeBackup(fullLibrary(), { appVersion: '0.1.0', exportedAt: NOW }), mtime: NOW });
    const original = await app.deps.snapshots.readAll();
    const { autoBackup } = await app.useCases.importBackup({ source: EXPORT });
    const imported = await app.deps.snapshots.readAll();

    await expect(app.useCases.restoreAutoBackup({ name: autoBackup })).rejects.toThrow(
      `Backup ${autoBackup} already exists and is never overwritten: try again in a second`
    );
    expect(await app.deps.snapshots.readAll()).toEqual(imported);
    expect(await app.deps.backups.read(autoBackup)).toEqual(original);
  });
});

describe('an invalid file', () => {
  /** A valid file of fullLibrary(), as an object to break */
  function validFile(): Record<string, any> {
    return JSON.parse(serializeBackup(fullLibrary(), { appVersion: '0.1.0', exportedAt: NOW }));
  }

  it.each([
    { name: 'broken JSON', content: () => '{"format": "nextgame-backup",', message: /^The file is not valid JSON: / },
    {
      name: 'a missing field',
      content: () => { const file = validFile(); delete file.data.games[0].platformId; return JSON.stringify(file); },
      message: /^data\.games\.0\.platformId: /,
    },
    {
      name: 'a reference to a missing genre',
      content: () => { const file = validFile(); file.data.genres.splice(0, 1); return JSON.stringify(file); },
      message: /^Game "Elden Ring" \(.+\) uses e3000000-0000-4000-8000-000000000001, which is not in genres$/,
    },
    {
      name: 'an unknown version',
      content: () => JSON.stringify({ ...validFile(), version: 7 }),
      message: /^This file comes from a newer version of NextGame/,
    },
  ])('is refused without changing anything, with a message that names the problem: $name', async ({ content, message }) => {
    const app = application();
    disk.files.set(EXPORT, { content: content(), mtime: NOW });
    const before = await app.deps.snapshots.readAll();

    const error = await app.useCases.importBackup({ source: EXPORT }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).toMatch(message);
    expect(await app.deps.snapshots.readAll()).toEqual(before);
    expect(await app.useCases.listAutoBackups()).toEqual([]);
  });
});
