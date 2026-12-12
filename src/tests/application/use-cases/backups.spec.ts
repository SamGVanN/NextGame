/*
 * Backup use cases tests: exportBackup, importBackup, listAutoBackups, restoreAutoBackup,
 * and the automatic backup with its rotation
 */

import { describe, it, expect, vi } from 'vitest';
import { autoBackupName, MAX_AUTO_BACKUPS } from '../../../application/services/autoBackup.service';
import { makeExportBackup } from '../../../application/use-cases/exportBackup.useCase';
import { makeImportBackup } from '../../../application/use-cases/importBackup.useCase';
import { makeListAutoBackups } from '../../../application/use-cases/listAutoBackups.useCase';
import { makeRestoreAutoBackup } from '../../../application/use-cases/restoreAutoBackup.useCase';
import { createReferenceItem } from '../../../domain/entities/ReferenceItem';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import type { DataSnapshot } from '../../../domain/types/DataSnapshot';
import { makeGame, rank } from '../../domain/gameFactory';
import { BEFORE, NOW, collection, createTestDependencies, testId, type TestDependencies } from '../testDependencies';

/** Name of the automatic backup made by a use case, with the clock of the tests */
const AUTO = autoBackupName(NOW);

/** A valid library unlike the one of createTestDependencies: other ids, an archived genre */
function otherLibrary(): DataSnapshot {
  const platform = testId(901);
  const genre = testId(902);
  return {
    platforms: [createReferenceItem({ id: platform, label: 'Mega Drive', sortOrder: 0 })],
    sources: [],
    genres: [
      createReferenceItem({ id: genre, label: 'Puzzle', sortOrder: 0 }),
      createReferenceItem({ id: testId(903), label: 'Rhythm', sortOrder: 1, archived: true }),
    ],
    games: [
      makeGame({
        id: testId(904), title: 'Imported', manualRank: rank(1), platformId: platform, genreIds: [genre],
        createdAt: BEFORE, updatedAt: BEFORE,
      }),
    ],
  };
}

/** Dependencies holding the usual collection */
function setup(): { deps: TestDependencies; before: Promise<DataSnapshot> } {
  const deps = createTestDependencies(collection());
  return { deps, before: deps.snapshots.readAll() };
}

/** Old automatic backups auto_2026-01-01T00-00-00.json and on, one per second */
async function writeOldAutoBackups(deps: TestDependencies, count: number): Promise<string[]> {
  const names = Array.from({ length: count }, (_, second) => autoBackupName(new Date(2026, 0, 1, 0, 0, second)));
  for (const name of names) await deps.backups.write(name, otherLibrary());
  return names;
}

describe('autoBackupName', () => {
  it('names the backup with the local time, to the second', () => {
    expect(autoBackupName(new Date(2026, 2, 4, 5, 6, 7))).toBe('auto_2026-03-04T05-06-07.json');
    expect(autoBackupName(new Date(2026, 11, 31, 23, 59, 59))).toBe('auto_2026-12-31T23-59-59.json');
  });
});

describe('exportBackup', () => {
  it('writes every list entry, archived ones included, and every game to the chosen file', async () => {
    const { deps, before } = setup();
    await makeExportBackup(deps)({ destination: 'D:/export.json' });
    const written = deps.backupFile.written('D:/export.json');
    expect(written).toEqual(await before);
    expect(written?.platforms.some((entry) => entry.archived)).toBe(true);
  });

  it('rejects when the file cannot be written', async () => {
    const { deps } = setup();
    deps.backupFile.failNextWrite(new Error('Disk full'));
    await expect(makeExportBackup(deps)({ destination: 'D:/export.json' })).rejects.toThrow('Disk full');
  });

  it('refuses an empty destination', async () => {
    const { deps } = setup();
    await expect(makeExportBackup(deps)({ destination: '' })).rejects.toThrow(ValidationError);
  });
});

describe('importBackup', () => {
  it('replaces the whole library and keeps the previous one in an automatic backup', async () => {
    const { deps, before } = setup();
    deps.backupFile.put('D:/backup.json', otherLibrary());
    const result = await makeImportBackup(deps)({ source: 'D:/backup.json' });
    expect(result).toEqual({ autoBackup: AUTO });
    expect(await deps.snapshots.readAll()).toEqual(otherLibrary());
    expect(await deps.backups.read(AUTO)).toEqual(await before);
  });

  it('refuses an invalid file without saving or changing anything', async () => {
    const { deps, before } = setup();
    deps.backupFile.putInvalid('D:/broken.json', 'data.games.0.title: Invalid input');
    await expect(makeImportBackup(deps)({ source: 'D:/broken.json' })).rejects.toThrow(
      new ValidationError('data.games.0.title: Invalid input')
    );
    expect(await deps.snapshots.readAll()).toEqual(await before);
    expect(deps.backups.names()).toEqual([]);
  });

  it('refuses a file whose game uses a genre it does not contain, without changing anything', async () => {
    const { deps, before } = setup();
    const library = otherLibrary();
    library.genres = library.genres.slice(1);
    deps.backupFile.put('D:/backup.json', library);
    await expect(makeImportBackup(deps)({ source: 'D:/backup.json' })).rejects.toThrow(/which is not in genres/);
    expect(await deps.snapshots.readAll()).toEqual(await before);
    expect(deps.backups.names()).toEqual([]);
  });

  it('stops before replacing anything when the automatic backup fails', async () => {
    const { deps, before } = setup();
    deps.backupFile.put('D:/backup.json', otherLibrary());
    deps.backups.failNext('write', new Error('Permission denied'));
    await expect(makeImportBackup(deps)({ source: 'D:/backup.json' })).rejects.toThrow('Permission denied');
    expect(await deps.snapshots.readAll()).toEqual(await before);
  });

  it('stops before replacing anything when the rotation fails', async () => {
    const { deps, before } = setup();
    await writeOldAutoBackups(deps, MAX_AUTO_BACKUPS);
    deps.backupFile.put('D:/backup.json', otherLibrary());
    deps.backups.failNext('delete', new Error('File locked'));
    await expect(makeImportBackup(deps)({ source: 'D:/backup.json' })).rejects.toThrow('File locked');
    expect(await deps.snapshots.readAll()).toEqual(await before);
  });

  it('refuses a second replacement in the same second, without overwriting the first backup', async () => {
    const { deps, before } = setup();
    deps.backupFile.put('D:/backup.json', otherLibrary());
    await makeImportBackup(deps)({ source: 'D:/backup.json' });
    const imported = await deps.snapshots.readAll();
    await expect(makeImportBackup(deps)({ source: 'D:/backup.json' })).rejects.toThrow('already exists');
    expect(await deps.snapshots.readAll()).toEqual(imported);
    expect(await deps.backups.read(AUTO)).toEqual(await before);
  });

  it('changes nothing when the replacement fails', async () => {
    const { deps, before } = setup();
    deps.backupFile.put('D:/backup.json', otherLibrary());
    deps.snapshots.failNextReplace(new Error('FOREIGN KEY constraint failed'));
    await expect(makeImportBackup(deps)({ source: 'D:/backup.json' })).rejects.toThrow('FOREIGN KEY');
    expect(await deps.snapshots.readAll()).toEqual(await before);
  });

  it('refuses an empty source', async () => {
    const { deps } = setup();
    await expect(makeImportBackup(deps)({ source: '' })).rejects.toThrow(ValidationError);
  });
});

describe('rotation of the automatic backups', () => {
  it(`keeps the ${MAX_AUTO_BACKUPS} most recent automatic backups and never touches other files`, async () => {
    const { deps } = setup();
    const old = await writeOldAutoBackups(deps, MAX_AUTO_BACKUPS);
    const others = ['export.json', 'auto_backup.json', 'pre-migration_2026-01-01T00-00-00_v2.db', 'Auto_2020-01-01T00-00-00.json'];
    for (const name of others) await deps.backups.write(name, otherLibrary());
    deps.backupFile.put('D:/backup.json', otherLibrary());

    await makeImportBackup(deps)({ source: 'D:/backup.json' });

    const expected = [...old.slice(1), AUTO, ...others].sort();
    expect(deps.backups.names()).toEqual(expected);
  });

  it('deletes nothing while there are fewer automatic backups than the limit', async () => {
    const { deps } = setup();
    const old = await writeOldAutoBackups(deps, MAX_AUTO_BACKUPS - 1);
    deps.backupFile.put('D:/backup.json', otherLibrary());
    await makeImportBackup(deps)({ source: 'D:/backup.json' });
    expect(deps.backups.names()).toEqual([...old, AUTO].sort());
  });
});

describe('listAutoBackups', () => {
  it('lists the automatic backups only, newest first, with their date, size and number of games', async () => {
    const { deps } = setup();
    const old = await writeOldAutoBackups(deps, 2);
    await deps.backups.write('export.json', otherLibrary());
    deps.backupFile.put('D:/backup.json', otherLibrary());
    await makeImportBackup(deps)({ source: 'D:/backup.json' });

    const list = await makeListAutoBackups(deps)();
    expect(list.map((entry) => entry.name)).toEqual([AUTO, old[1], old[0]]);
    expect(list[0]).toEqual({
      name: AUTO,
      createdAt: NOW,
      sizeBytes: expect.any(Number),
      gameCount: collection().length,
      problem: null,
    });
    expect(list[0]?.sizeBytes).toBeGreaterThan(0);
    expect(list[1]?.gameCount).toBe(1);
  });

  it('keeps an invalid backup in the list, with its problem', async () => {
    const { deps } = setup();
    deps.backups.putInvalid('auto_2026-01-01T00-00-00.json', 'The file is not valid JSON');
    expect(await makeListAutoBackups(deps)()).toEqual([
      expect.objectContaining({ name: 'auto_2026-01-01T00-00-00.json', gameCount: null, problem: 'The file is not valid JSON' }),
    ]);
  });

  it('lets an error other than an invalid file go up', async () => {
    const { deps } = setup();
    await writeOldAutoBackups(deps, 1);
    vi.spyOn(deps.backups, 'read').mockRejectedValueOnce(new Error('Disk unreadable'));
    await expect(makeListAutoBackups(deps)()).rejects.toThrow('Disk unreadable');
  });

  it('returns an empty list when there is no backup', async () => {
    expect(await makeListAutoBackups(createTestDependencies())()).toEqual([]);
  });
});

describe('restoreAutoBackup', () => {
  it('replaces the whole library and keeps the previous one in a new automatic backup', async () => {
    const { deps, before } = setup();
    const [name] = await writeOldAutoBackups(deps, 1);
    const result = await makeRestoreAutoBackup(deps)({ name: name! });
    expect(result).toEqual({ autoBackup: AUTO });
    expect(await deps.snapshots.readAll()).toEqual(otherLibrary());
    expect(await deps.backups.read(AUTO)).toEqual(await before);
  });

  it('raises NotFoundError for a backup that does not exist', async () => {
    const { deps, before } = setup();
    await expect(makeRestoreAutoBackup(deps)({ name: 'auto_2020-01-01T00-00-00.json' })).rejects.toThrow(NotFoundError);
    expect(await deps.snapshots.readAll()).toEqual(await before);
  });

  it.each(['export.json', '../nextgame.db', 'auto_2026-01-01T00-00-00.json/../x', ''])(
    'refuses %j, which is not the name of an automatic backup',
    async (name) => {
      const { deps } = setup();
      const read = vi.spyOn(deps.backups, 'read');
      await expect(makeRestoreAutoBackup(deps)({ name })).rejects.toThrow(ValidationError);
      expect(read).not.toHaveBeenCalled();
    }
  );

  it('refuses an invalid backup without changing anything', async () => {
    const { deps, before } = setup();
    deps.backups.putInvalid('auto_2026-01-01T00-00-00.json', 'Unknown backup version: 0');
    await expect(makeRestoreAutoBackup(deps)({ name: 'auto_2026-01-01T00-00-00.json' })).rejects.toThrow(
      'Unknown backup version: 0'
    );
    expect(await deps.snapshots.readAll()).toEqual(await before);
  });
});
