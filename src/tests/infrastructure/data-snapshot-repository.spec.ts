/*
 * SqliteDataSnapshotRepository tests, on in-memory SQLite behind the same sqlite-proxy code as the app
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createDatabase } from '../../infrastructure/database/connection';
import { SqliteDataSnapshotRepository } from '../../infrastructure/database/repositories/SqliteDataSnapshotRepository';
import { makeGame, rank } from '../domain/gameFactory';
import { LIBRARY_IDS, fullLibrary } from '../helpers/library';
import { createTestDriver } from './betterSqliteDriver';

let sqlite: Database.Database;
let repository: SqliteDataSnapshotRepository;

function count(table: string): number {
  return Number(sqlite.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get());
}

beforeEach(() => {
  const test = createTestDriver();
  sqlite = test.sqlite;
  repository = new SqliteDataSnapshotRepository(createDatabase(test.driver));
});

describe('readAll', () => {
  it('reads the seeded lists of a new database, and no game', async () => {
    const snapshot = await repository.readAll();
    expect(snapshot.platforms).toHaveLength(4);
    expect(snapshot.sources).toHaveLength(10);
    expect(snapshot.genres).toHaveLength(34);
    expect(snapshot.games).toEqual([]);
  });
});

describe('replaceAll', () => {
  it('replaces the three lists and the games: what is read back is what was given', async () => {
    await repository.replaceAll(fullLibrary());
    const read = await repository.readAll();
    expect(read).toEqual({ ...fullLibrary(), games: expect.arrayContaining(fullLibrary().games) });
    expect(read.games).toHaveLength(3);
    // The seeded entries are gone: only the library's remain
    expect(count('platforms')).toBe(2);
    expect(count('game_genres')).toBe(3);
  });

  it('empties everything when given an empty library', async () => {
    await repository.replaceAll(fullLibrary());
    await repository.replaceAll({ platforms: [], sources: [], genres: [], games: [] });
    for (const table of ['platforms', 'sources', 'genres', 'games', 'game_genres']) expect(count(table)).toBe(0);
  });

  it('changes nothing when a statement fails in the middle', async () => {
    await repository.replaceAll(fullLibrary());
    const before = await repository.readAll();
    const broken = fullLibrary();
    // Passes the domain factories, but its platform is in no list: the foreign key refuses it
    broken.games.push(makeGame({ title: 'Broken', manualRank: rank(2), platformId: LIBRARY_IDS.gog }));
    await expect(repository.replaceAll(broken)).rejects.toThrow(/FOREIGN KEY/);
    expect(await repository.readAll()).toEqual(before);
  });
});
