/*
 * FsBackupStorage and FsBackupFile tests
 * tauri-plugin-fs is replaced by an in-memory disk: what is tested is how the adapters use it.
 * The real plugin and its permissions are exercised in `npm run tauri dev` (phase 04 LOG).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@tauri-apps/plugin-fs', () => import('../helpers/memoryDisk'));

import { NotFoundError } from '../../domain/errors/NotFoundError';
import { ValidationError } from '../../domain/errors/ValidationError';
import { parseBackup } from '../../infrastructure/backup/backupSchema';
import { FsBackupFile } from '../../infrastructure/filesystem/FsBackupFile';
import { FsBackupStorage } from '../../infrastructure/filesystem/FsBackupStorage';
import { disk, exists, mkdir, writeTextFile } from '../helpers/memoryDisk';
import { fullLibrary } from '../helpers/library';

const META = { appVersion: '0.1.0', now: () => new Date('2026-12-12T10:00:00.000Z') };
const APP_DATA = { baseDir: 14 };

beforeEach(() => disk.reset());

describe('FsBackupStorage', () => {
  it('writes a backup in the backups folder of <appDataDir>, creating the folder', async () => {
    await new FsBackupStorage(META).write('auto_2026-12-12T11-00-00.json', fullLibrary());
    expect(mkdir).toHaveBeenCalledWith('backups', { ...APP_DATA, recursive: true });
    expect(writeTextFile).toHaveBeenCalledWith('backups/auto_2026-12-12T11-00-00.json', expect.any(String), {
      ...APP_DATA,
      createNew: true,
    });
    const content = JSON.parse(disk.files.get('<AppData>/backups/auto_2026-12-12T11-00-00.json')!.content);
    expect(content).toMatchObject({ appVersion: '0.1.0', exportedAt: '2026-12-12T10:00:00.000Z' });
  });

  it('never overwrites a backup', async () => {
    const storage = new FsBackupStorage(META);
    await storage.write('auto_2026-12-12T11-00-00.json', fullLibrary());
    const content = disk.files.get('<AppData>/backups/auto_2026-12-12T11-00-00.json')!.content;
    await expect(storage.write('auto_2026-12-12T11-00-00.json', { platforms: [], sources: [], genres: [], games: [] })).rejects.toThrow(
      'Backup auto_2026-12-12T11-00-00.json already exists and is never overwritten: try again in a second'
    );
    expect(disk.files.get('<AppData>/backups/auto_2026-12-12T11-00-00.json')!.content).toBe(content);
  });

  it('still refuses to overwrite a backup created between the check and the write', async () => {
    const storage = new FsBackupStorage(META);
    await storage.write('auto_2026-12-12T11-00-00.json', fullLibrary());
    const content = disk.files.get('<AppData>/backups/auto_2026-12-12T11-00-00.json')!.content;
    exists.mockResolvedValueOnce(false);
    await expect(storage.write('auto_2026-12-12T11-00-00.json', fullLibrary())).rejects.toThrow(/The file exists/);
    expect(disk.files.get('<AppData>/backups/auto_2026-12-12T11-00-00.json')!.content).toBe(content);
  });

  it('reads back what it wrote', async () => {
    const storage = new FsBackupStorage(META);
    await storage.write('auto_2026-12-12T11-00-00.json', fullLibrary());
    expect(await storage.read('auto_2026-12-12T11-00-00.json')).toEqual(fullLibrary());
  });

  it('raises NotFoundError for a backup that does not exist', async () => {
    await expect(new FsBackupStorage(META).read('auto_2020-01-01T00-00-00.json')).rejects.toThrow(NotFoundError);
  });

  it('raises ValidationError for a damaged backup', async () => {
    disk.files.set('<AppData>/backups/auto_2026-12-12T11-00-00.json', { content: '{', mtime: new Date() });
    await expect(new FsBackupStorage(META).read('auto_2026-12-12T11-00-00.json')).rejects.toThrow(ValidationError);
  });

  it('lists the JSON files of the folder with their date and size, and nothing else', async () => {
    const storage = new FsBackupStorage(META);
    disk.clock.now = () => new Date('2026-12-12T11:00:00.000Z');
    await storage.write('auto_2026-12-12T11-00-00.json', fullLibrary());
    disk.files.set('<AppData>/backups/pre-migration_2026-12-12T10-00-00_v2.db', { content: 'sqlite', mtime: new Date() });
    disk.files.set('<AppData>/backups/old/auto_2020-01-01T00-00-00.json', { content: '{}', mtime: new Date() });
    disk.files.set('<AppData>/elsewhere.json', { content: '{}', mtime: new Date() });

    const content = disk.files.get('<AppData>/backups/auto_2026-12-12T11-00-00.json')!.content;
    expect(await storage.list()).toEqual([
      {
        name: 'auto_2026-12-12T11-00-00.json',
        createdAt: new Date('2026-12-12T11:00:00.000Z'),
        sizeBytes: new TextEncoder().encode(content).length,
      },
    ]);
  });

  it('lists nothing when the folder does not exist yet', async () => {
    expect(await new FsBackupStorage(META).list()).toEqual([]);
  });

  it('raises an error when the system gives no modification date', async () => {
    disk.files.set('<AppData>/backups/auto_2026-12-12T11-00-00.json', { content: '{}', mtime: null });
    await expect(new FsBackupStorage(META).list()).rejects.toThrow(
      'The system gives no modification date for backup auto_2026-12-12T11-00-00.json'
    );
  });

  it('deletes a backup, and does nothing for one that does not exist', async () => {
    const storage = new FsBackupStorage(META);
    await storage.write('auto_2026-12-12T11-00-00.json', fullLibrary());
    await storage.delete('auto_2026-12-12T11-00-00.json');
    await storage.delete('auto_2026-12-12T11-00-00.json');
    expect(disk.files.size).toBe(0);
  });
});

describe('FsBackupFile', () => {
  it('writes the file at the chosen path, outside <appDataDir>', async () => {
    await new FsBackupFile(META).write('D:/Sauvegardes/nextgame.json', fullLibrary());
    expect(writeTextFile).toHaveBeenCalledWith('D:/Sauvegardes/nextgame.json', expect.any(String));
    expect(parseBackup(disk.files.get('D:/Sauvegardes/nextgame.json')!.content)).toEqual(fullLibrary());
  });

  it('reads back what it wrote', async () => {
    const file = new FsBackupFile(META);
    await file.write('D:/Sauvegardes/nextgame.json', fullLibrary());
    expect(await file.read('D:/Sauvegardes/nextgame.json')).toEqual(fullLibrary());
  });

  it('raises ValidationError for a file that is not a backup', async () => {
    disk.files.set('D:/notes.json', { content: '{"todo": []}', mtime: new Date() });
    await expect(new FsBackupFile(META).read('D:/notes.json')).rejects.toThrow(ValidationError);
  });
});
