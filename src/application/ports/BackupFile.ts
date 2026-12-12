/*
 * BackupFile Port
 * A backup file chosen by the user (manual export and import), anywhere on the disk.
 * The implementation reads and writes the file, converts it and validates it: the use cases
 * only see snapshots.
 */

import type { DataSnapshot } from '../../domain/types/DataSnapshot';

/**
 * Reading and writing of a backup file at a given path
 * @interface
 */
interface BackupFile {
  /**
   * Writes the data to a backup file, replacing it if it exists
   * @param path Path chosen by the user
   * @param snapshot The data to save
   */
  write(path: string, snapshot: DataSnapshot): Promise<void>;

  /**
   * Reads a backup file
   * @param path Path chosen by the user
   * @returns Its data, every object built by the domain factories
   * @throws {ValidationError} If the file is not a valid backup, naming the problem
   */
  read(path: string): Promise<DataSnapshot>;
}

export type { BackupFile };
