/*
 * SqliteDataSnapshotRepository
 * DataSnapshotRepository on SQLite: reads the four tables, or replaces them in one batch.
 */

import type { DataSnapshotRepository } from '../../../domain/ports/DataSnapshotRepository';
import type { DataSnapshot } from '../../../domain/types/DataSnapshot';
import type { ReferenceItem } from '../../../domain/entities/ReferenceItem';
import type { AppDatabase } from '../connection';
import { gameGenres, games, genres, platforms, sources } from '../schema';
import { runAtomically } from './runAtomically';
import { SqliteGameRepository, insertGameStatements } from './SqliteGameRepository';
import { SqliteReferenceListRepository } from './SqliteReferenceListRepository';

/**
 * DataSnapshotRepository on SQLite
 */
class SqliteDataSnapshotRepository implements DataSnapshotRepository {
  constructor(private readonly db: AppDatabase) {}

  async readAll(): Promise<DataSnapshot> {
    // Several reads without a transaction: safe while the application has a single window
    const all = { includeArchived: true };
    return {
      platforms: await new SqliteReferenceListRepository(this.db, platforms).findAll(all),
      sources: await new SqliteReferenceListRepository(this.db, sources).findAll(all),
      genres: await new SqliteReferenceListRepository(this.db, genres).findAll(all),
      games: await new SqliteGameRepository(this.db).findAll(),
    };
  }

  async replaceAll(snapshot: DataSnapshot): Promise<void> {
    // Children first when deleting, parents first when inserting: foreign keys hold at each step
    await runAtomically(this.db, [
      this.db.delete(gameGenres),
      this.db.delete(games),
      this.db.delete(platforms),
      this.db.delete(sources),
      this.db.delete(genres),
      ...this.insertItems(platforms, snapshot.platforms),
      ...this.insertItems(sources, snapshot.sources),
      ...this.insertItems(genres, snapshot.genres),
      ...snapshot.games.flatMap((game) => insertGameStatements(this.db, game)),
    ]);
  }

  /**
   * Statement that inserts the entries of a list, if there are any
   */
  private insertItems(table: typeof platforms | typeof sources | typeof genres, items: readonly ReferenceItem[]) {
    if (items.length === 0) return [];
    return [
      this.db.insert(table).values(
        items.map((item) => ({ id: item.id, label: item.label, archived: item.archived, sortOrder: item.sortOrder }))
      ),
    ];
  }
}

export { SqliteDataSnapshotRepository };
