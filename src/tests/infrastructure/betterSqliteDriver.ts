/*
 * SqlDriver for the tests: in-memory SQLite with better-sqlite3 (a native Node module, never
 * shipped in the application). It applies the same migration files as the application and,
 * like sqlx in the application, enforces foreign keys. Not a spec file.
 */

import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import type { SqlDriver } from '../../infrastructure/database/SqlDriver';

const MIGRATIONS_DIR = new URL('../../infrastructure/database/migrations/', import.meta.url);

/**
 * Migration file names in the order of drizzle-kit's journal
 */
function migrationFiles(): string[] {
  const journal: { entries: { tag: string }[] } = JSON.parse(
    readFileSync(new URL('meta/_journal.json', MIGRATIONS_DIR), 'utf8')
  );
  return journal.entries.map((entry) => `${entry.tag}.sql`);
}

/**
 * Reads one migration file
 * @param file File name, e.g. 0000_init.sql
 */
function readMigration(file: string): string {
  return readFileSync(new URL(file, MIGRATIONS_DIR), 'utf8');
}

/**
 * Creates a fresh in-memory database with every migration applied
 * @returns The driver for Drizzle, and the raw connection to plant data that bypasses the repositories
 */
function createTestDriver(): { driver: SqlDriver; sqlite: Database.Database } {
  const sqlite = new Database(':memory:');
  // Off by default in SQLite; sqlx (hence the application) turns it on for every connection
  sqlite.pragma('foreign_keys = ON');
  for (const file of migrationFiles()) {
    sqlite.exec(readMigration(file));
  }

  const driver: SqlDriver = {
    async query(sql, params, method) {
      const statement = sqlite.prepare(sql);
      if (method === 'run') {
        statement.run(...params);
        return [];
      }
      return statement
        .raw()
        .all(...params)
        .map((row) => {
          if (!Array.isArray(row)) throw new Error('raw() should return each row as an array');
          return row;
        });
    },
    async runBatch(statements) {
      sqlite.transaction(() => {
        for (const { sql, params } of statements) {
          sqlite.prepare(sql).run(...params);
        }
      })();
    },
  };
  return { driver, sqlite };
}

export { createTestDriver, migrationFiles, readMigration };
