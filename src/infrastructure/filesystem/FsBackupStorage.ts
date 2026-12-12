/*
 * FsBackupStorage
 * BackupStorage in the backups folder of the application data, through tauri-plugin-fs.
 * The capability only opens that folder (src-tauri/capabilities/default.json).
 */

import { BaseDirectory, exists, mkdir, readDir, readTextFile, remove, stat, writeTextFile } from '@tauri-apps/plugin-fs';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import type { BackupStorage } from '../../domain/ports/BackupStorage';
import type { BackupEntry } from '../../domain/types/BackupEntry';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';
import { parseBackup, serializeBackup } from '../backup/backupSchema';

/** Folder of the backups, in <appDataDir> (data-safety.md) */
const BACKUPS_DIR = 'backups';

/** Every path below is relative to <appDataDir> */
const IN_APP_DATA = { baseDir: BaseDirectory.AppData };

/** What a backup file records besides the data */
interface BackupMeta {
  appVersion: string;
  now: () => Date;
}

/**
 * Path of a backup, relative to <appDataDir>
 */
function backupPath(name: string): string {
  return `${BACKUPS_DIR}/${name}`;
}

/**
 * BackupStorage on the disk, one JSON file per backup
 */
class FsBackupStorage implements BackupStorage {
  /**
   * @param meta Version of the application and clock, written in each file
   */
  constructor(private readonly meta: BackupMeta) {}

  async write(name: string, snapshot: DataSnapshot): Promise<void> {
    await mkdir(BACKUPS_DIR, { ...IN_APP_DATA, recursive: true });
    // Checked first for a clear message; createNew still refuses a file created in between
    if (await exists(backupPath(name), IN_APP_DATA)) {
      throw new Error(`Backup ${name} already exists and is never overwritten: try again in a second`);
    }
    const content = serializeBackup(snapshot, { appVersion: this.meta.appVersion, exportedAt: this.meta.now() });
    await writeTextFile(backupPath(name), content, { ...IN_APP_DATA, createNew: true });
  }

  async list(): Promise<BackupEntry[]> {
    if (!(await exists(BACKUPS_DIR, IN_APP_DATA))) return [];
    const files = (await readDir(BACKUPS_DIR, IN_APP_DATA)).filter(
      (entry) => entry.isFile && entry.name.endsWith('.json')
    );
    return Promise.all(
      files.map(async ({ name }) => {
        const info = await stat(backupPath(name), IN_APP_DATA);
        if (info.mtime === null) throw new Error(`The system gives no modification date for backup ${name}`);
        return { name, createdAt: info.mtime, sizeBytes: info.size };
      })
    );
  }

  async read(name: string): Promise<DataSnapshot> {
    if (!(await exists(backupPath(name), IN_APP_DATA))) throw new NotFoundError(`Backup not found: ${name}`);
    return parseBackup(await readTextFile(backupPath(name), IN_APP_DATA));
  }

  async delete(name: string): Promise<void> {
    if (await exists(backupPath(name), IN_APP_DATA)) await remove(backupPath(name), IN_APP_DATA);
  }
}

export { FsBackupStorage };
export type { BackupMeta };
