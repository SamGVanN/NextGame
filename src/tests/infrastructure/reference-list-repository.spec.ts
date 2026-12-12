/*
 * SqliteReferenceListRepository tests, on in-memory SQLite
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createDatabase } from '../../infrastructure/database/connection';
import { genres, platforms } from '../../infrastructure/database/schema';
import {
  SqliteReferenceListRepository,
} from '../../infrastructure/database/repositories/SqliteReferenceListRepository';
import {
  archiveReferenceItem,
  createReferenceItem,
  renameReferenceItem,
} from '../../domain/entities/ReferenceItem';
import { ValidationError } from '../../domain/errors/ValidationError';
import { createTestDriver } from './betterSqliteDriver';

let sqlite: Database.Database;
let platformRepository: SqliteReferenceListRepository;
let genreRepository: SqliteReferenceListRepository;

beforeEach(() => {
  const test = createTestDriver();
  sqlite = test.sqlite;
  const db = createDatabase(test.driver);
  platformRepository = new SqliteReferenceListRepository(db, platforms);
  genreRepository = new SqliteReferenceListRepository(db, genres);
});

describe('findAll', () => {
  it('returns the entries of its own table only, by sort order', async () => {
    const found = await platformRepository.findAll({ includeArchived: true });
    expect(found.map((item) => item.label)).toEqual(['PC', 'Switch', 'PlayStation', 'Xbox']);
    expect(await genreRepository.findAll({ includeArchived: true })).toHaveLength(34);
  });

  it('leaves archived entries out unless asked for', async () => {
    const [pc] = await platformRepository.findAll({ includeArchived: false });
    await platformRepository.save(archiveReferenceItem(pc));
    const offered = await platformRepository.findAll({ includeArchived: false });
    expect(offered.map((item) => item.label)).toEqual(['Switch', 'PlayStation', 'Xbox']);
    const all = await platformRepository.findAll({ includeArchived: true });
    expect(all.map((item) => item.label)).toEqual(['PC', 'Switch', 'PlayStation', 'Xbox']);
    expect(all[0].archived).toBe(true);
  });

  it('orders equal sort orders by label', async () => {
    await platformRepository.save(createReferenceItem({ id: crypto.randomUUID(), label: 'Atari', sortOrder: 0 }));
    const found = await platformRepository.findAll({ includeArchived: true });
    expect(found.slice(0, 2).map((item) => item.label)).toEqual(['Atari', 'PC']);
  });
});

describe('findById', () => {
  it('finds an entry, archived or not, and null for an unknown id', async () => {
    const [pc] = await platformRepository.findAll({ includeArchived: false });
    await platformRepository.save(archiveReferenceItem(pc));
    expect(await platformRepository.findById(pc.id)).toEqual({ ...pc, archived: true });
    expect(await platformRepository.findById(crypto.randomUUID())).toBeNull();
  });

  it('does not find an entry of another list', async () => {
    const [action] = await genreRepository.findAll({ includeArchived: false });
    expect(await platformRepository.findById(action.id)).toBeNull();
  });
});

describe('save', () => {
  it('adds a new entry', async () => {
    const steamDeck = createReferenceItem({ id: crypto.randomUUID(), label: 'Steam Deck', sortOrder: 4 });
    await platformRepository.save(steamDeck);
    expect(await platformRepository.findById(steamDeck.id)).toEqual(steamDeck);
  });

  it('renames an entry in place', async () => {
    const [pc] = await platformRepository.findAll({ includeArchived: false });
    await platformRepository.save(renameReferenceItem(pc, 'Windows'));
    expect((await platformRepository.findById(pc.id))?.label).toBe('Windows');
    expect(await platformRepository.findAll({ includeArchived: true })).toHaveLength(4);
  });

  it('is refused by the database for a label differing only by case', async () => {
    const duplicate = createReferenceItem({ id: crypto.randomUUID(), label: 'xbox', sortOrder: 9 });
    const error: unknown = await platformRepository.save(duplicate).catch((caught: unknown) => caught);
    // Drizzle wraps a failed single query ("Failed query: ..."); SQLite's reason is the cause
    expect(error).toBeInstanceOf(Error);
    expect(error instanceof Error ? String(error.cause) : '').toMatch(/UNIQUE constraint failed: platforms.label/);
  });
});

describe('saveAll', () => {
  it('saves new and existing entries together', async () => {
    const [pc] = await platformRepository.findAll({ includeArchived: true });
    const steamDeck = createReferenceItem({ id: crypto.randomUUID(), label: 'Steam Deck', sortOrder: 10 });
    await platformRepository.saveAll([steamDeck, { ...pc, sortOrder: 11 }]);
    const found = await platformRepository.findAll({ includeArchived: true });
    expect(found.map((item) => item.label)).toEqual(['Switch', 'PlayStation', 'Xbox', 'Steam Deck', 'PC']);
  });

  it('does nothing with an empty list', async () => {
    await platformRepository.saveAll([]);
    expect(await platformRepository.findAll({ includeArchived: true })).toHaveLength(4);
  });

  it('changes nothing when a statement fails in the middle', async () => {
    const before = await platformRepository.findAll({ includeArchived: true });
    const [pc, nintendoSwitch] = before;
    // A reordering that swaps the first two entries, then a label already used by Xbox
    const duplicate = createReferenceItem({ id: crypto.randomUUID(), label: 'XBOX', sortOrder: 9 });
    const saving = platformRepository.saveAll([
      { ...pc, sortOrder: nintendoSwitch.sortOrder },
      { ...nintendoSwitch, sortOrder: pc.sortOrder },
      duplicate,
    ]);
    await expect(saving).rejects.toThrow(/UNIQUE constraint failed: platforms.label/);
    expect(await platformRepository.findAll({ includeArchived: true })).toEqual(before);
  });
});

describe('no deletion', () => {
  it('has no method that deletes or removes an entry', () => {
    const methods = Object.getOwnPropertyNames(SqliteReferenceListRepository.prototype);
    expect(methods.filter((name) => /delete|remove/i.test(name))).toEqual([]);
  });
});

describe('corrupted rows', () => {
  it.each([
    { column: 'label', value: '  ' },
    { column: 'id', value: 'not-a-uuid' },
    { column: 'sort_order', value: -1 },
  ])('raise an error naming the table when $column is $value', async ({ column, value }) => {
    sqlite.prepare(`UPDATE platforms SET ${column} = ? WHERE label = 'Xbox'`).run(value);
    const reading = platformRepository.findAll({ includeArchived: true });
    await expect(reading).rejects.toThrow(ValidationError);
    await expect(reading).rejects.toThrow(/in table platforms/);
  });
});
