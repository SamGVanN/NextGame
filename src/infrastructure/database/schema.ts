/*
 * Database schema
 * SQLite tables for the games and the three user-managed lists (docs/REFERENCE/domain-model.md).
 * Migrations are generated from this file by drizzle-kit (`npm run db:generate`).
 *
 * Choices:
 * - No CHECK constraint: the domain factories re-check every row read, rules live in one place.
 * - No unique index on manual ranks: two games briefly share a rank while a list is renumbered.
 * - Lists are never deleted: foreign keys towards them RESTRICT, only game_genres follows its game.
 */

import { sql } from 'drizzle-orm';
import { integer, primaryKey, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/**
 * A user-managed list: platforms, sources or genres. One table per list, so that a foreign key
 * cannot mix a platform and a genre.
 * @param name The table name
 */
function referenceTable<TName extends string>(name: TName) {
  return sqliteTable(
    name,
    {
      id: text('id').primaryKey(),
      label: text('label').notNull(),
      archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
      sortOrder: integer('sort_order').notNull(),
    },
    // Case-insensitive uniqueness. NOCASE only folds ASCII letters: assertUniqueLabel() in the
    // domain is the real rule, this index is a last safety net.
    (table) => [uniqueIndex(`${name}_label_unique`).on(sql`${table.label} COLLATE NOCASE`)]
  );
}

export const platforms = referenceTable('platforms');
export const sources = referenceTable('sources');
export const genres = referenceTable('genres');

export const games = sqliteTable('games', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  owned: integer('owned', { mode: 'boolean' }).notNull(),
  manualRank: integer('manual_rank'),
  platformId: text('platform_id').references(() => platforms.id, { onDelete: 'restrict' }),
  sourceId: text('source_id').references(() => sources.id, { onDelete: 'restrict' }),
  gameModes: text('game_modes').notNull(), // JSON array of GameMode codes
  status: text('status').notNull(),
  releaseState: text('release_state').notNull(),
  metascore: integer('metascore'),
  hltbMain: integer('hltb_main'),
  hltbMainExtra: integer('hltb_main_extra'),
  hltbCompletionist: integer('hltb_completionist'),
  rating: real('rating'),
  timePlayed: integer('time_played'),
  notes: text('notes').notNull(),
  coverUrl: text('cover_url'),
  bannerUrl: text('banner_url'),
  releaseDate: text('release_date'),
  rawgId: integer('rawg_id'),
  igdbId: integer('igdb_id'),
  createdAt: text('created_at').notNull(), // ISO 8601
  updatedAt: text('updated_at').notNull(), // ISO 8601
});

export const gameGenres = sqliteTable(
  'game_genres',
  {
    gameId: text('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    genreId: text('genre_id')
      .notNull()
      .references(() => genres.id, { onDelete: 'restrict' }),
    position: integer('position').notNull(), // Keeps the order of Game.genreIds
  },
  (table) => [primaryKey({ columns: [table.gameId, table.genreId] })]
);
