/*
 * BackupStorage Port
 * The automatic backups, stored by name in the backups folder of the application (phase 04).
 * The file format is the implementation's business: the domain only sees snapshots.
 */

import type { BackupEntry } from '../types/BackupEntry';
import type { DataSnapshot } from '../types/DataSnapshot';

/**
 * Storage of the automatic backups
 * @interface
 */
interface BackupStorage {
  /**
   * Writes a new backup. A backup is never overwritten: one of the same name makes it fail.
   * @param name The backup name
   * @param snapshot The data to save
   * @throws {Error} If a backup of this name already exists
   */
  write(name: string, snapshot: DataSnapshot): Promise<void>;

  /**
   * Lists the stored backups, whatever their name
   */
  list(): Promise<BackupEntry[]>;

  /**
   * Reads a backup
   * @param name The backup name
   * @returns Its data, every object built by the domain factories
   * @throws {NotFoundError} If the backup does not exist
   * @throws {ValidationError} If the file is not a valid backup, naming the problem
   */
  read(name: string): Promise<DataSnapshot>;

  /**
   * Deletes a backup, for the rotation of automatic backups. Does nothing if it does not exist.
   * @param name The backup name
   */
  delete(name: string): Promise<void>;
}

export type { BackupStorage };
