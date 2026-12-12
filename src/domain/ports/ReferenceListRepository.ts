/*
 * ReferenceListRepository Port
 * Persistence of one user-managed list: platforms, sources or genres (implemented in phase 02).
 * One instance per list. There is deliberately no delete: entries are archived, never deleted.
 */

import type { ReferenceItem } from '../entities/ReferenceItem';

/**
 * Persistence of the entries of one user-managed list
 * @interface
 */
interface ReferenceListRepository {
  /**
   * Finds the entries of the list, by sort order
   * @param options includeArchived: false for the entries offered for a new choice,
   *   true for every entry (to display the games that still use an archived one)
   */
  findAll(options: { includeArchived: boolean }): Promise<ReferenceItem[]>;

  /**
   * Finds an entry by id, archived or not
   * @param id The entry id
   * @returns The entry, or null if it does not exist
   */
  findById(id: string): Promise<ReferenceItem | null>;

  /**
   * Inserts or updates an entry (creation, renaming, archiving, reordering)
   * @param item The entry to save
   */
  save(item: ReferenceItem): Promise<void>;

  /**
   * Inserts or updates several entries atomically: all are saved or none is
   * (a reordering touches several entries at once)
   * @param items The entries to save
   */
  saveAll(items: readonly ReferenceItem[]): Promise<void>;
}

export type { ReferenceListRepository };
