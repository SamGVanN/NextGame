/*
 * Migration 3 of phase 10 (banner, optional platform), applied to a database of migration 2
 * that holds games, as the SQL plugin does: foreign keys on, inside a transaction.
 * Temporary: the migration is folded into the first one before delivery (PRD of phase 10).
 */

import Database from 'better-sqlite3';
import { describe, it, expect } from 'vitest';
import { migrationFiles, readMigration } from './betterSqliteDriver';

const MIGRATION_3 = '0002_phase10_banner_optional_platform.sql';

const RAWG_IMAGE = 'https://media.rawg.io/media/games/hollow.jpg';
const IGDB_IMAGE = 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg';
const OTHER_IMAGE = 'https://example.com/media.rawg.io/typed.jpg';

/** A database with migrations 1 and 2 only, foreign keys on as sqlx does */
function databaseOfMigration2(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const files = migrationFiles();
  expect(files.indexOf(MIGRATION_3)).toBe(2);
  for (const file of files.slice(0, 2)) sqlite.exec(readMigration(file));
  return sqlite;
}

/** Id of a seeded entry */
function idOf(sqlite: Database.Database, table: string, label: string): string {
  const row = sqlite.prepare(`SELECT id FROM ${table} WHERE label = ?`).get(label) as { id: string };
  return row.id;
}

/** Plants games with genres, in the shape of migration 2 */
function plantGames(sqlite: Database.Database): void {
  const pc = idOf(sqlite, 'platforms', 'PC');
  const steam = idOf(sqlite, 'sources', 'Steam');
  const insert = sqlite.prepare(
    `INSERT INTO games (id, title, owned, manual_rank, platform_id, source_id, game_modes, status,
       release_state, notes, cover_url, created_at, updated_at)
     VALUES (?, ?, 1, ?, ?, ?, '["solo"]', 'todo', 'released', 'note', ?, '2026-12-01T00:00:00.000Z',
       '2026-12-02T00:00:00.000Z')`
  );
  insert.run('g1', 'Hollow Knight', 1, pc, steam, RAWG_IMAGE);
  insert.run('g2', 'Celeste', 2, pc, null, IGDB_IMAGE);
  insert.run('g3', 'Typed', 3, pc, null, OTHER_IMAGE);
  insert.run('g4', 'Bare', 4, pc, null, null);
  const genre = sqlite.prepare('INSERT INTO game_genres (game_id, genre_id, position) VALUES (?, ?, ?)');
  genre.run('g1', idOf(sqlite, 'genres', 'Metroidvania / Sidescroller'), 0);
  genre.run('g1', idOf(sqlite, 'genres', 'Action'), 1);
  genre.run('g2', idOf(sqlite, 'genres', 'Plateforme'), 0);
}

/** Applies migration 3 the way sqlx does: one transaction */
function applyMigration3(sqlite: Database.Database): void {
  sqlite.exec('BEGIN');
  sqlite.exec(readMigration(MIGRATION_3));
  sqlite.exec('COMMIT');
}

const allGenres = (sqlite: Database.Database) =>
  sqlite.prepare('SELECT game_id, genre_id, position FROM game_genres ORDER BY game_id, position').all();

describe('migration 3 (phase 10)', () => {
  it('rests on a fact: inside a transaction, PRAGMA foreign_keys=OFF has no effect', () => {
    const sqlite = databaseOfMigration2();
    sqlite.exec('BEGIN');
    sqlite.exec('PRAGMA foreign_keys=OFF');
    expect(sqlite.pragma('foreign_keys', { simple: true })).toBe(1);
    sqlite.exec('ROLLBACK');
  });

  it('keeps every game and every genre of a game', () => {
    const sqlite = databaseOfMigration2();
    plantGames(sqlite);
    const genresBefore = allGenres(sqlite);
    expect(genresBefore).toHaveLength(3);
    applyMigration3(sqlite);
    expect(sqlite.prepare('SELECT id FROM games ORDER BY id').pluck().all()).toEqual(['g1', 'g2', 'g3', 'g4']);
    expect(allGenres(sqlite)).toEqual(genresBefore);
  });

  it('keeps the other fields of a game', () => {
    const sqlite = databaseOfMigration2();
    plantGames(sqlite);
    const before = sqlite.prepare("SELECT * FROM games WHERE id = 'g1'").get() as Record<string, unknown>;
    applyMigration3(sqlite);
    const after = sqlite.prepare("SELECT * FROM games WHERE id = 'g1'").get() as Record<string, unknown>;
    const { cover_url: _cover, ...kept } = before;
    expect(after).toMatchObject(kept);
  });

  it('moves an image of RAWG to the banner, and keeps any other image as the cover', () => {
    const sqlite = databaseOfMigration2();
    plantGames(sqlite);
    applyMigration3(sqlite);
    const images = sqlite.prepare('SELECT id, cover_url, banner_url FROM games ORDER BY id').all();
    expect(images).toEqual([
      { id: 'g1', cover_url: null, banner_url: RAWG_IMAGE },
      { id: 'g2', cover_url: IGDB_IMAGE, banner_url: null },
      { id: 'g3', cover_url: OTHER_IMAGE, banner_url: null },
      { id: 'g4', cover_url: null, banner_url: null },
    ]);
  });

  it('accepts a game without platform, and still refuses a platform that does not exist', () => {
    const sqlite = databaseOfMigration2();
    applyMigration3(sqlite);
    const insert = sqlite.prepare(
      `INSERT INTO games (id, title, owned, platform_id, game_modes, status, release_state, notes, created_at, updated_at)
       VALUES (?, 'Later', 0, ?, '[]', 'todo', 'released', '', '', '')`
    );
    expect(() => insert.run('g5', null)).not.toThrow();
    expect(() => insert.run('g6', 'no-such-platform')).toThrow(/FOREIGN KEY/);
  });

  it('still removes the genres of a deleted game, and leaves no working table behind', () => {
    const sqlite = databaseOfMigration2();
    plantGames(sqlite);
    applyMigration3(sqlite);
    sqlite.prepare("DELETE FROM games WHERE id = 'g1'").run();
    expect(allGenres(sqlite)).toHaveLength(1);
    expect(sqlite.pragma('foreign_key_check')).toEqual([]);
    const tables = sqlite
      .prepare("SELECT name FROM sqlite_master WHERE name LIKE '\\_\\_%' ESCAPE '\\' UNION SELECT name FROM sqlite_temp_master")
      .pluck()
      .all();
    expect(tables).toEqual([]);
  });
});
