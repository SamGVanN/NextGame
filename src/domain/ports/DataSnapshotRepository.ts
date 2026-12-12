/*
 * DataSnapshotRepository Port
 * Reads or replaces the whole library at once (implemented in phase 04).
 */

import type { DataSnapshot } from '../types/DataSnapshot';

/**
 * Access to the whole library, for backups
 * @interface
 */
interface DataSnapshotRepository {
  /**
   * Reads every list entry (archived included) and every game
   */
  readAll(): Promise<DataSnapshot>;

  /**
   * Replaces the three lists and the games atomically (import and restore): on failure,
   * nothing is changed. List entries that are not in the snapshot disappear: a restore brings
   * back a whole state, the previous one being kept in an automatic backup.
   * @param snapshot The new content of the library, checked with assertConsistentSnapshot()
   */
  replaceAll(snapshot: DataSnapshot): Promise<void>;
}

export type { DataSnapshotRepository };
