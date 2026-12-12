/*
 * FsBackupFile
 * BackupFile through tauri-plugin-fs. The path comes from the open or save dialog of
 * tauri-plugin-dialog, which adds the chosen file to the fs scope at runtime: no capability
 * opens the rest of the disk.
 */

import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';
import type { BackupFile } from '../../application/ports/BackupFile';
import { parseBackup, serializeBackup } from '../backup/backupSchema';
import type { BackupMeta } from './FsBackupStorage';

/**
 * BackupFile on the disk
 */
class FsBackupFile implements BackupFile {
  /**
   * @param meta Version of the application and clock, written in each file
   */
  constructor(private readonly meta: BackupMeta) {}

  async write(path: string, snapshot: DataSnapshot): Promise<void> {
    const content = serializeBackup(snapshot, { appVersion: this.meta.appVersion, exportedAt: this.meta.now() });
    await writeTextFile(path, content);
  }

  async read(path: string): Promise<DataSnapshot> {
    return parseBackup(await readTextFile(path));
  }
}

export { FsBackupFile };
