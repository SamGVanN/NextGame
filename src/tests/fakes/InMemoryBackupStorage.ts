/*
 * InMemoryBackupStorage
 * Test double of the BackupStorage port. Snapshots are kept as values; a stored file can be
 * made invalid, and a write or delete can be made to fail.
 */

import { NotFoundError } from '../../domain/errors/NotFoundError';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { BackupStorage } from '../../domain/ports/BackupStorage';
import type { BackupEntry } from '../../domain/types/BackupEntry';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';

/** Methods that failNext() can make fail */
type BackupWrite = 'write' | 'delete';

/** A stored file: valid snapshot, or the problem its reading reports */
type StoredBackup = { entry: BackupEntry; content: DataSnapshot | { problem: string } };

/**
 * BackupStorage kept in memory
 */
class InMemoryBackupStorage implements BackupStorage {
  private readonly files = new Map<string, StoredBackup>();
  private readonly failures = new Map<BackupWrite, Error>();

  /**
   * @param now Clock giving the creation date of each written backup
   */
  constructor(private readonly now: () => Date) {}

  /**
   * Makes the next call of a method reject without changing anything
   */
  failNext(method: BackupWrite, error: Error = new Error(`Simulated ${method} failure`)): void {
    this.failures.set(method, error);
  }

  /**
   * Stores a file whose reading fails, like a damaged or foreign file
   * @param name The file name
   * @param problem The message of the ValidationError raised on reading
   */
  putInvalid(name: string, problem: string): void {
    this.files.set(name, { entry: { name, createdAt: this.now(), sizeBytes: 1 }, content: { problem } });
  }

  /** Names of the stored files, sorted */
  names(): string[] {
    return [...this.files.keys()].sort();
  }

  async write(name: string, snapshot: DataSnapshot): Promise<void> {
    this.throwIfFailing('write');
    // Like the port requires: a backup is never overwritten
    if (this.files.has(name)) throw new Error(`Backup ${name} already exists and is never overwritten`);
    const sizeBytes = JSON.stringify(snapshot).length;
    this.files.set(name, { entry: { name, createdAt: this.now(), sizeBytes }, content: structuredClone(snapshot) });
  }

  async list(): Promise<BackupEntry[]> {
    return [...this.files.values()].map(({ entry }) => ({ ...entry }));
  }

  async read(name: string): Promise<DataSnapshot> {
    const file = this.files.get(name);
    if (file === undefined) throw new NotFoundError(`Backup not found: ${name}`);
    if ('problem' in file.content) throw new ValidationError(file.content.problem);
    return structuredClone(file.content);
  }

  async delete(name: string): Promise<void> {
    this.throwIfFailing('delete');
    this.files.delete(name);
  }

  /**
   * Throws the error planned by failNext() for this method, once
   */
  private throwIfFailing(method: BackupWrite): void {
    const error = this.failures.get(method);
    if (error === undefined) return;
    this.failures.delete(method);
    throw error;
  }
}

export { InMemoryBackupStorage };
