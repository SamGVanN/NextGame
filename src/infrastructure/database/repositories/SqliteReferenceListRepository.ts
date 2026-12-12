/*
 * SqliteReferenceListRepository
 * ReferenceListRepository on SQLite, one instance per list table. There is no delete.
 */

import { asc, eq, getTableName } from 'drizzle-orm';
import { createReferenceItem, type ReferenceItem } from '../../../domain/entities/ReferenceItem';
import type { ReferenceListRepository } from '../../../domain/ports/ReferenceListRepository';
import type { AppDatabase } from '../connection';
import type { genres, platforms, sources } from '../schema';
import { convertRow } from './corruptedRow';
import { runAtomically } from './runAtomically';

/** The three list tables, which share the same columns */
type ReferenceTable = typeof platforms | typeof sources | typeof genres;

type ReferenceRow = ReferenceTable['$inferSelect'];

/**
 * ReferenceListRepository on one SQLite list table
 */
class SqliteReferenceListRepository implements ReferenceListRepository {
  /**
   * @param db The database
   * @param table platforms, sources or genres
   */
  constructor(
    private readonly db: AppDatabase,
    private readonly table: ReferenceTable
  ) {}

  async findAll(options: { includeArchived: boolean }): Promise<ReferenceItem[]> {
    const table = this.table;
    const query = this.db.select().from(table);
    const rows = options.includeArchived
      ? await query.orderBy(asc(table.sortOrder), asc(table.label))
      : await query.where(eq(table.archived, false)).orderBy(asc(table.sortOrder), asc(table.label));
    return rows.map((row) => this.toItem(row));
  }

  async findById(id: string): Promise<ReferenceItem | null> {
    const row = await this.db.select().from(this.table).where(eq(this.table.id, id)).get();
    return row === undefined ? null : this.toItem(row);
  }

  async save(item: ReferenceItem): Promise<void> {
    await this.upsert(item);
  }

  async saveAll(items: readonly ReferenceItem[]): Promise<void> {
    await runAtomically(this.db, items.map((item) => this.upsert(item)));
  }

  /**
   * Statement that inserts an entry or updates it in place
   */
  private upsert(item: ReferenceItem) {
    const row = { id: item.id, label: item.label, archived: item.archived, sortOrder: item.sortOrder };
    return this.db.insert(this.table).values(row).onConflictDoUpdate({ target: this.table.id, set: row });
  }

  /**
   * Converts a row through the domain factory
   * @throws {ValidationError} If the row is corrupted
   */
  private toItem(row: ReferenceRow): ReferenceItem {
    return convertRow(getTableName(this.table), row.id, () => createReferenceItem(row));
  }
}

export { SqliteReferenceListRepository };
