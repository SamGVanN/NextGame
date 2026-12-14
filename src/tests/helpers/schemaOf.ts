/*
 * Test helper: the structure of a SQLite database, as SQLite reports it (columns, foreign keys,
 * indexes), independent of how the CREATE statements were written. Not a spec file.
 */

import type Database from 'better-sqlite3';

/** Tables of the application: those of SQLite and of the migration tools are left out */
function tableNames(sqlite: Database.Database): string[] {
  return sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name")
    .pluck()
    .all() as string[];
}

/**
 * The structure of every table of a database
 * @param sqlite The database
 * @returns Per table, its columns, foreign keys and indexes, in a stable order
 */
function schemaOf(sqlite: Database.Database): Record<string, unknown> {
  const schema: Record<string, unknown> = {};
  for (const table of tableNames(sqlite)) {
    const indexes = (sqlite.pragma(`index_list('${table}')`) as { name: string; unique: number; origin: string; partial: number }[])
      .map((index) => ({
        name: index.name,
        unique: index.unique,
        origin: index.origin,
        partial: index.partial,
        columns: (sqlite.pragma(`index_xinfo('${index.name}')`) as { name: string | null; coll: string; desc: number; key: number }[])
          .filter((column) => column.key === 1)
          .map(({ name, coll, desc }) => ({ name, coll, desc })),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    schema[table] = {
      columns: sqlite.pragma(`table_info('${table}')`),
      foreignKeys: (sqlite.pragma(`foreign_key_list('${table}')`) as Record<string, unknown>[]).map(
        ({ table: target, from, to, on_update, on_delete }) => ({ table: target, from, to, on_update, on_delete })
      ),
      indexes,
    };
  }
  return schema;
}

export { schemaOf };
