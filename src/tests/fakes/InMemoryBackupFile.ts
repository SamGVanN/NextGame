/*
 * InMemoryBackupFile
 * Test double of the BackupFile port: files are kept as snapshots, keyed by path. A file can be
 * made invalid, and the next write can be made to fail.
 */

import { ValidationError } from '../../domain/errors/ValidationError';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';
import type { BackupFile } from '../../application/ports/BackupFile';

/**
 * BackupFile kept in memory
 */
class InMemoryBackupFile implements BackupFile {
  private readonly files = new Map<string, DataSnapshot | { problem: string }>();
  private failure: Error | null = null;

  /** Makes the next write reject without writing anything */
  failNextWrite(error: Error = new Error('Simulated write failure')): void {
    this.failure = error;
  }

  /**
   * Puts a valid file, as if the user had one on the disk
   */
  put(path: string, snapshot: DataSnapshot): void {
    this.files.set(path, structuredClone(snapshot));
  }

  /**
   * Puts a file whose reading fails with this problem
   */
  putInvalid(path: string, problem: string): void {
    this.files.set(path, { problem });
  }

  /** The snapshot written at a path, undefined if none */
  written(path: string): DataSnapshot | undefined {
    const file = this.files.get(path);
    return file === undefined || 'problem' in file ? undefined : structuredClone(file);
  }

  async write(path: string, snapshot: DataSnapshot): Promise<void> {
    if (this.failure !== null) {
      const error = this.failure;
      this.failure = null;
      throw error;
    }
    this.files.set(path, structuredClone(snapshot));
  }

  async read(path: string): Promise<DataSnapshot> {
    const file = this.files.get(path);
    if (file === undefined) throw new Error(`No such file: ${path}`);
    if ('problem' in file) throw new ValidationError(file.problem);
    return structuredClone(file);
  }
}

export { InMemoryBackupFile };
