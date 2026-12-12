/*
 * InMemoryReferenceListRepository
 * Test double of the ReferenceListRepository port for one list. Like the port, it has no
 * delete. Writes are all or nothing, and a write can be made to fail.
 */

import type { ReferenceItem } from '../../domain/entities/ReferenceItem';
import type { ReferenceListRepository } from '../../domain/ports/ReferenceListRepository';

/** Write methods that failNext() can make fail */
type ReferenceWrite = 'save' | 'saveAll';

/**
 * ReferenceListRepository kept in memory, ordered like the SQLite one (sort order, then label)
 */
class InMemoryReferenceListRepository implements ReferenceListRepository {
  private readonly items = new Map<string, ReferenceItem>();
  private readonly failures = new Map<ReferenceWrite, Error>();

  /**
   * @param initial Entries already stored
   */
  constructor(initial: readonly ReferenceItem[] = []) {
    for (const item of initial) this.items.set(item.id, { ...item });
  }

  /**
   * Makes the next call of a write method reject without changing anything
   * @param method The write method
   * @param error The error to reject with
   */
  failNext(method: ReferenceWrite, error: Error = new Error(`Simulated ${method} failure`)): void {
    this.failures.set(method, error);
  }

  async findAll(options: { includeArchived: boolean }): Promise<ReferenceItem[]> {
    return [...this.items.values()]
      .filter((item) => options.includeArchived || !item.archived)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
      .map((item) => ({ ...item }));
  }

  async findById(id: string): Promise<ReferenceItem | null> {
    const item = this.items.get(id);
    return item === undefined ? null : { ...item };
  }

  async save(item: ReferenceItem): Promise<void> {
    this.throwIfFailing('save');
    this.items.set(item.id, { ...item });
  }

  async saveAll(items: readonly ReferenceItem[]): Promise<void> {
    this.throwIfFailing('saveAll');
    for (const item of items) this.items.set(item.id, { ...item });
  }

  /**
   * Replaces every stored entry, outside the port: used by InMemoryDataSnapshotRepository
   * @param items The new content
   */
  reset(items: readonly ReferenceItem[]): void {
    this.items.clear();
    for (const item of items) this.items.set(item.id, { ...item });
  }

  /**
   * Throws the error planned by failNext() for this method, once
   */
  private throwIfFailing(method: ReferenceWrite): void {
    const error = this.failures.get(method);
    if (error === undefined) return;
    this.failures.delete(method);
    throw error;
  }
}

export { InMemoryReferenceListRepository };
