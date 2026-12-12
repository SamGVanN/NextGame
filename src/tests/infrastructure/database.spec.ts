/*
 * Database tests: migrations, initial values, foreign keys and the Drizzle connection
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { eq, getTableName } from 'drizzle-orm';
import { getTableConfig } from 'drizzle-orm/sqlite-core';
import { createDatabase } from '../../infrastructure/database/connection';
import { gameGenres, games, genres, platforms, sources } from '../../infrastructure/database/schema';
import { convertRow } from '../../infrastructure/database/repositories/corruptedRow';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { SqlDriver } from '../../infrastructure/database/SqlDriver';
import { createTestDriver, migrationFiles, readMigration } from './betterSqliteDriver';

const RUST_MIGRATIONS = readFileSync(new URL('../../../src-tauri/src/migrations.rs', import.meta.url), 'utf8');

describe('migrations', () => {
  it('are all embedded in the application, in the order of the journal', () => {
    const embedded = [...RUST_MIGRATIONS.matchAll(/migrations\/(\d{4}_[\w-]+\.sql)/g)].map((match) => match[1]);
    expect(embedded).toEqual(migrationFiles());
  });

  it('are versioned 1..N in the application', () => {
    const versions = [...RUST_MIGRATIONS.matchAll(/version: (\d+)/g)].map((match) => Number(match[1]));
    expect(versions).toEqual(migrationFiles().map((_, index) => index + 1));
  });

  it('use LF line endings, so that their sqlx checksum is the same on every OS', () => {
    for (const file of migrationFiles()) {
      expect(readMigration(file)).not.toContain('\r');
    }
  });
});

describe('a new database', () => {
  it.each([
    { name: 'platforms', table: platforms, labels: ['PC', 'Switch', 'PlayStation', 'Xbox'] },
    {
      name: 'sources',
      table: sources,
      labels: [
        'Amazon Games', 'Battle.net', 'Copie physique', 'EA', 'Epic Games',
        'GOG', 'Origin', 'Steam', 'Switch', 'Uplay',
      ],
    },
  ])('contains the initial $name of the Excel workbook, in order', async ({ table, labels }) => {
    const db = createDatabase(createTestDriver().driver);
    const rows = await db.select().from(table).orderBy(table.sortOrder);
    expect(rows.map((row) => row.label)).toEqual(labels);
    expect(rows.every((row) => !row.archived)).toBe(true);
  });

  it('contains the 34 initial genres, accents included', async () => {
    const db = createDatabase(createTestDriver().driver);
    const rows = await db.select().from(genres).orderBy(genres.sortOrder);
    expect(rows).toHaveLength(34);
    expect(rows[0].label).toBe('Action');
    expect(rows.map((row) => row.label)).toContain('Médiéval');
    expect(rows.at(-1)?.label).toBe('Zombies');
    expect(rows.map((row) => row.sortOrder)).toEqual(rows.map((_, index) => index));
  });

  it('refuses a game that references a platform that does not exist', () => {
    const { sqlite } = createTestDriver();
    const insert = sqlite.prepare(
      `INSERT INTO games
         (id, title, owned, platform_id, game_modes, status, release_state, notes, created_at, updated_at)
       VALUES ('g', 'Orphan', 1, 'no-such-platform', '[]', 'todo', 'released', '', '', '')`
    );
    expect(() => insert.run()).toThrow(/FOREIGN KEY/);
  });

  it('refuses a second label differing only by case', () => {
    const { sqlite } = createTestDriver();
    const insert = sqlite.prepare("INSERT INTO platforms (id, label, sort_order) VALUES ('x', 'pc', 9)");
    expect(() => insert.run()).toThrow(/UNIQUE/);
  });
});

describe('schema', () => {
  /** Foreign keys of a table as "column -> table (on delete)" */
  function foreignKeys(table: typeof games | typeof gameGenres): string[] {
    return getTableConfig(table).foreignKeys.map((foreignKey) => {
      const reference = foreignKey.reference();
      const column = reference.columns[0].name;
      return `${column} -> ${getTableName(reference.foreignTable)} (${foreignKey.onDelete})`;
    });
  }

  it('never cascades a deletion towards the user-managed lists', () => {
    expect(foreignKeys(games)).toEqual(['platform_id -> platforms (restrict)', 'source_id -> sources (restrict)']);
  });

  it('removes the genre rows of a deleted game', () => {
    expect(foreignKeys(gameGenres)).toEqual(['game_id -> games (cascade)', 'genre_id -> genres (restrict)']);
  });
});

describe('convertRow', () => {
  it('reports a non-Error failure too, with the table and the id', () => {
    const failing = () => {
      throw 'plain string';
    };
    expect(() => convertRow('games', 'g1', failing)).toThrow(ValidationError);
    expect(() => convertRow('games', 'g1', failing)).toThrow('Corrupted row g1 in table games: plain string');
  });
});

describe('createDatabase', () => {
  it('returns a single row for get, and undefined when there is none', async () => {
    const db = createDatabase(createTestDriver().driver);
    expect((await db.select().from(platforms).where(eq(platforms.label, 'PC')).get())?.label).toBe('PC');
    expect(await db.select().from(platforms).where(eq(platforms.label, 'Dreamcast')).get()).toBeUndefined();
  });

  it('sends a batch of writes to the driver as one atomic batch', async () => {
    const { driver } = createTestDriver();
    const batches: number[] = [];
    const spy: SqlDriver = {
      query: driver.query,
      runBatch: async (statements) => {
        batches.push(statements.length);
        await driver.runBatch(statements);
      },
    };
    const db = createDatabase(spy);
    await db.batch([
      db.insert(platforms).values({ id: 'a', label: 'Dreamcast', sortOrder: 4 }),
      db.insert(platforms).values({ id: 'b', label: 'Saturn', sortOrder: 5 }),
    ]);
    expect(batches).toEqual([2]);
    expect(await db.select().from(platforms)).toHaveLength(6);
  });

  it('refuses a read inside a batch, which would silently return nothing', async () => {
    const db = createDatabase(createTestDriver().driver);
    await expect(
      db.batch([
        db.insert(platforms).values({ id: 'a', label: 'Dreamcast', sortOrder: 4 }),
        db.select().from(platforms),
      ])
    ).rejects.toThrow(/Only write statements/);
    expect(await db.select().from(platforms)).toHaveLength(4);
  });
});
