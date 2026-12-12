/*
 * BackupStorage Port
 * Storage of backup snapshots (implemented in phase 04).
 * The snapshot format is not the domain's business: content is opaque text here.
 */

import type { BackupEntry } from '../types/BackupEntry';

/**
 * Storage of backup snapshots
 * @interface
 */
interface BackupStorage {
  /**
   * Writes a snapshot
   * @param name The snapshot name
   * @param content The serialized snapshot
   */
  write(name: string, content: string): Promise<void>;

  /**
   * Lists the stored snapshots
   */
  list(): Promise<BackupEntry[]>;

  /**
   * Reads a snapshot
   * @param name The snapshot name
   * @returns Its content, or null if it does not exist
   */
  read(name: string): Promise<string | null>;

  /**
   * Deletes a snapshot, for the rotation of automatic backups. Does nothing if it does not exist.
   * @param name The snapshot name
   */
  delete(name: string): Promise<void>;
}

export type { BackupStorage };
