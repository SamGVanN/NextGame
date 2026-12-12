/*
 * SqliteGameRepository tests, on in-memory SQLite behind the same sqlite-proxy code as the app
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createDatabase } from '../../infrastructure/database/connection';
import { SqliteGameRepository } from '../../infrastructure/database/repositories/SqliteGameRepository';
import type { Game } from '../../domain/entities/Game';
import { ValidationError } from '../../domain/errors/ValidationError';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createMinutes } from '../../domain/value-objects/Minutes';
import { createPersonalRating } from '../../domain/value-objects/PersonalRating';
import { makeGame, rank } from '../domain/gameFactory';
import { createTestDriver } from './betterSqliteDriver';

/** A valid UUID v4 that no list contains */
const MISSING_ID = '00000000-0000-4000-8000-000000000000';

let sqlite: Database.Database;
let repository: SqliteGameRepository;
let ids: Record<'pc' | 'switch' | 'steam' | 'rpg' | 'action' | 'fps', string>;

/** Id of a seeded list entry */
function seeded(table: string, label: string): string {
  const id: unknown = sqlite.prepare(`SELECT id FROM ${table} WHERE label = ?`).pluck().get(label);
  if (typeof id !== 'string') throw new Error(`${label} missing from ${table}`);
  return id;
}

/** A valid game that references seeded list entries */
function game(overrides: Parameters<typeof makeGame>[0] = {}): Game {
  return makeGame({ platformId: ids.pc, ...overrides });
}

/** A game with every optional field filled, and genres out of alphabetical and id order */
function fullGame(): Game {
  return game({
    title: 'Elden Ring',
    owned: true,
    manualRank: rank(3),
    platformId: ids.pc,
    sourceId: ids.steam,
    genreIds: [ids.rpg, ids.fps, ids.action],
    gameModes: ['pvp', 'solo', 'pve'],
    status: 'playing',
    releaseState: 'early_access',
    metascore: createMetascore(96),
    hltbMain: createMinutes(3540),
    hltbMainExtra: createMinutes(6060),
    hltbCompletionist: createMinutes(8280),
    rating: createPersonalRating(9.5),
    timePlayed: createMinutes(4321),
    notes: "Notes avec 'apostrophes', accents é et\nretour à la ligne",
    coverUrl: 'https://media.rawg.io/media/games/elden-ring.jpg',
    releaseDate: '2022-02-25',
    rawgId: 326243,
    igdbId: 119133,
    createdAt: new Date('2026-01-02T03:04:05.678Z'),
    updatedAt: new Date('2026-12-12T12:00:00.000Z'),
  });
}

function count(table: string): number {
  const value: unknown = sqlite.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get();
  return Number(value);
}

beforeEach(() => {
  const test = createTestDriver();
  sqlite = test.sqlite;
  repository = new SqliteGameRepository(createDatabase(test.driver));
  ids = {
    pc: seeded('platforms', 'PC'),
    switch: seeded('platforms', 'Switch'),
    steam: seeded('sources', 'Steam'),
    rpg: seeded('genres', 'RPG'),
    action: seeded('genres', 'Action'),
    fps: seeded('genres', 'FPS'),
  };
});

describe('reading an empty database', () => {
  it('finds no game', async () => {
    expect(await repository.findAll()).toEqual([]);
    expect(await repository.findById(MISSING_ID)).toBeNull();
  });
});

describe('a saved game read back', () => {
  it('is identical, every field, genre order and mode order included', async () => {
    const original = fullGame();
    await repository.save(original);
    expect(await repository.findById(original.id)).toEqual(original);
    expect(await repository.findAll()).toEqual([original]);
  });

  it('is identical with zero values and empty lists', async () => {
    const zero = createMinutes(0);
    const original = game({
      owned: false,
      metascore: createMetascore(0),
      hltbMain: zero,
      rating: createPersonalRating(0),
      timePlayed: zero,
      genreIds: [],
      gameModes: [],
    });
    await repository.save(original);
    expect(await repository.findById(original.id)).toEqual(original);
  });

  it('is identical when finished, without rank', async () => {
    const original = game({ status: 'finished', manualRank: null });
    await repository.save(original);
    expect(await repository.findById(original.id)).toEqual(original);
  });
});

describe('save', () => {
  it('updates an existing game and replaces its genres, without duplicating it', async () => {
    const original = fullGame();
    await repository.save(original);
    const updated: Game = { ...original, title: 'Elden Ring Nightreign', genreIds: [ids.action], manualRank: rank(1) };
    await repository.save(updated);
    expect(await repository.findAll()).toEqual([updated]);
    expect(count('game_genres')).toBe(1);
  });

  it('refuses a platform that does not exist', async () => {
    await expect(repository.save(game({ platformId: MISSING_ID }))).rejects.toThrow(/FOREIGN KEY/);
    expect(count('games')).toBe(0);
  });

  it('refuses a genre that does not exist, and saves nothing of the game', async () => {
    await expect(repository.save(game({ genreIds: [ids.rpg, MISSING_ID] }))).rejects.toThrow(/FOREIGN KEY/);
    expect(count('games')).toBe(0);
    expect(count('game_genres')).toBe(0);
  });
});

describe('saveAll', () => {
  it('saves several games', async () => {
    const games = [fullGame(), game({ title: 'Hades', platformId: ids.switch }), game({ owned: false })];
    await repository.saveAll(games);
    const found = await repository.findAll();
    expect(found).toHaveLength(3);
    expect(found).toEqual(expect.arrayContaining(games));
  });

  it('does nothing with an empty list', async () => {
    await repository.saveAll([]);
    expect(count('games')).toBe(0);
  });

  it('changes nothing when a statement fails in the middle', async () => {
    const first = game({ title: 'First', manualRank: rank(1) });
    const second = game({ title: 'Second', manualRank: rank(2) });
    await repository.saveAll([first, second]);

    // A renumbering that swaps the two ranks, then a third game that breaks a foreign key
    const swappedFirst: Game = { ...first, manualRank: rank(2) };
    const swappedSecond: Game = { ...second, manualRank: rank(1) };
    const broken = game({ title: 'Broken', platformId: MISSING_ID });
    await expect(repository.saveAll([swappedFirst, swappedSecond, broken])).rejects.toThrow();

    expect(await repository.findById(first.id)).toEqual(first);
    expect(await repository.findById(second.id)).toEqual(second);
    expect(await repository.findById(broken.id)).toBeNull();
  });
});

describe('delete', () => {
  it('removes the game and its genre rows', async () => {
    const kept = game({ genreIds: [ids.rpg] });
    const removed = fullGame();
    await repository.saveAll([kept, removed]);
    await repository.delete(removed.id);
    expect(await repository.findAll()).toEqual([kept]);
    expect(count('game_genres')).toBe(1);
  });

  it('does nothing for an unknown id', async () => {
    await repository.save(fullGame());
    await repository.delete(MISSING_ID);
    expect(count('games')).toBe(1);
  });
});

describe('replaceAll', () => {
  it('replaces every game', async () => {
    await repository.saveAll([fullGame(), game()]);
    const replacement = [game({ title: 'Imported', genreIds: [ids.fps, ids.rpg] })];
    await repository.replaceAll(replacement);
    expect(await repository.findAll()).toEqual(replacement);
    expect(count('game_genres')).toBe(2);
  });

  it('empties the collection when given no game', async () => {
    await repository.saveAll([fullGame(), game()]);
    await repository.replaceAll([]);
    expect(count('games')).toBe(0);
    expect(count('game_genres')).toBe(0);
  });

  it('keeps the previous games when the replacement fails in the middle', async () => {
    const previous = [fullGame(), game({ title: 'Hades' })];
    await repository.saveAll(previous);
    const replacement = [game({ title: 'Valid' }), game({ title: 'Broken', sourceId: MISSING_ID })];
    await expect(repository.replaceAll(replacement)).rejects.toThrow(/FOREIGN KEY/);
    const found = await repository.findAll();
    expect(found).toHaveLength(2);
    expect(found).toEqual(expect.arrayContaining(previous));
  });
});

describe('corrupted rows', () => {
  /** Saves a valid game, then corrupts one column behind the repository's back */
  async function corrupt(column: string, value: unknown): Promise<Game> {
    const original = fullGame();
    await repository.save(original);
    sqlite.prepare(`UPDATE games SET ${column} = ? WHERE id = ?`).run(value, original.id);
    return original;
  }

  it.each([
    { column: 'status', value: 'En cours' },
    { column: 'release_state', value: 'beta' },
    { column: 'manual_rank', value: null },
    { column: 'manual_rank', value: 0 },
    { column: 'metascore', value: 101 },
    { column: 'rating', value: 7.3 },
    { column: 'hltb_main', value: -5 },
    { column: 'game_modes', value: '{not json' },
    { column: 'game_modes', value: '"solo"' },
    { column: 'game_modes', value: '["Multijoueur"]' },
    { column: 'created_at', value: 'yesterday' },
    { column: 'release_date', value: '2022-02-30' },
    { column: 'title', value: '   ' },
  ])('raises an error naming the row when $column is $value', async ({ column, value }) => {
    const original = await corrupt(column, value);
    await expect(repository.findAll()).rejects.toThrow(ValidationError);
    await expect(repository.findById(original.id)).rejects.toThrow(`Corrupted row ${original.id} in table games`);
  });
});
