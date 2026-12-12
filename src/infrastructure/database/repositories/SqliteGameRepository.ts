/*
 * SqliteGameRepository
 * GameRepository on SQLite. Genres live in game_genres, ordered by position.
 * Every row read goes through the domain factories: corrupted data raises an error.
 */

import { asc, eq } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { z } from 'zod';
import { createGame, type Game } from '../../../domain/entities/Game';
import type { GameRepository } from '../../../domain/ports/GameRepository';
import { createGameMode } from '../../../domain/value-objects/GameMode';
import { createManualRank } from '../../../domain/value-objects/ManualRank';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { createMinutes } from '../../../domain/value-objects/Minutes';
import { createPersonalRating } from '../../../domain/value-objects/PersonalRating';
import { createPlayStatus } from '../../../domain/value-objects/PlayStatus';
import { createReleaseState } from '../../../domain/value-objects/ReleaseState';
import type { AppDatabase } from '../connection';
import { gameGenres, games } from '../schema';
import { convertRow } from './corruptedRow';
import { runAtomically } from './runAtomically';

type GameRow = typeof games.$inferSelect;
type GameGenreRow = typeof gameGenres.$inferSelect;

/** game_modes holds a JSON array of codes; each code is then checked by createGameMode() */
const gameModesSchema = z.array(z.string());

/** Dates are written with toISOString() */
const isoDateTimeSchema = z.iso.datetime();

/**
 * Converts a game to its row
 */
function toRow(game: Game): GameRow {
  return {
    id: game.id,
    title: game.title,
    owned: game.owned,
    manualRank: game.manualRank,
    platformId: game.platformId,
    sourceId: game.sourceId,
    gameModes: JSON.stringify(game.gameModes),
    status: game.status,
    releaseState: game.releaseState,
    metascore: game.metascore,
    hltbMain: game.hltbMain,
    hltbMainExtra: game.hltbMainExtra,
    hltbCompletionist: game.hltbCompletionist,
    rating: game.rating,
    timePlayed: game.timePlayed,
    notes: game.notes,
    coverUrl: game.coverUrl,
    releaseDate: game.releaseDate,
    rawgId: game.rawgId,
    igdbId: game.igdbId,
    createdAt: game.createdAt.toISOString(),
    updatedAt: game.updatedAt.toISOString(),
  };
}

/**
 * Converts a row and its genres to a game, through the domain factories
 * @throws {ValidationError} If the row is corrupted
 */
function toGame(row: GameRow, genreIds: string[]): Game {
  return convertRow('games', row.id, () =>
    createGame({
      id: row.id,
      title: row.title,
      owned: row.owned,
      manualRank: row.manualRank === null ? null : createManualRank(row.manualRank),
      platformId: row.platformId,
      sourceId: row.sourceId,
      genreIds,
      gameModes: gameModesSchema.parse(JSON.parse(row.gameModes)).map(createGameMode),
      status: createPlayStatus(row.status),
      releaseState: createReleaseState(row.releaseState),
      metascore: createMetascore(row.metascore),
      hltbMain: createMinutes(row.hltbMain),
      hltbMainExtra: createMinutes(row.hltbMainExtra),
      hltbCompletionist: createMinutes(row.hltbCompletionist),
      rating: createPersonalRating(row.rating),
      timePlayed: createMinutes(row.timePlayed),
      notes: row.notes,
      coverUrl: row.coverUrl,
      releaseDate: row.releaseDate,
      rawgId: row.rawgId,
      igdbId: row.igdbId,
      createdAt: new Date(isoDateTimeSchema.parse(row.createdAt)),
      updatedAt: new Date(isoDateTimeSchema.parse(row.updatedAt)),
    })
  );
}

/**
 * Groups genre rows by game, in position order
 * @param rows Rows sorted by position
 */
function genreIdsByGame(rows: readonly GameGenreRow[]): Map<string, string[]> {
  const byGame = new Map<string, string[]>();
  for (const row of rows) {
    const ids = byGame.get(row.gameId) ?? [];
    ids.push(row.genreId);
    byGame.set(row.gameId, ids);
  }
  return byGame;
}

/**
 * GameRepository on SQLite
 */
class SqliteGameRepository implements GameRepository {
  constructor(private readonly db: AppDatabase) {}

  async findAll(): Promise<Game[]> {
    // Two queries rather than a join: the Tauri driver keys columns by name (see TauriSqlDriver)
    const rows = await this.db.select().from(games);
    const genreRows = await this.db.select().from(gameGenres).orderBy(asc(gameGenres.position));
    const genres = genreIdsByGame(genreRows);
    return rows.map((row) => toGame(row, genres.get(row.id) ?? []));
  }

  async findById(id: string): Promise<Game | null> {
    const row = await this.db.select().from(games).where(eq(games.id, id)).get();
    if (row === undefined) return null;
    const genreRows = await this.db
      .select()
      .from(gameGenres)
      .where(eq(gameGenres.gameId, id))
      .orderBy(asc(gameGenres.position));
    return toGame(row, genreRows.map((genreRow) => genreRow.genreId));
  }

  async save(game: Game): Promise<void> {
    await this.saveAll([game]);
  }

  async saveAll(gamesToSave: readonly Game[]): Promise<void> {
    await runAtomically(this.db, gamesToSave.flatMap((game) => this.upsertStatements(game)));
  }

  async delete(id: string): Promise<void> {
    // One statement: game_genres rows follow through ON DELETE CASCADE
    await this.db.delete(games).where(eq(games.id, id));
  }

  async replaceAll(newGames: readonly Game[]): Promise<void> {
    await runAtomically(this.db, [
      this.db.delete(gameGenres),
      this.db.delete(games),
      ...newGames.flatMap((game) => this.insertStatements(game)),
    ]);
  }

  /**
   * Statements that insert a game and its genres into empty tables
   */
  private insertStatements(game: Game): BatchItem<'sqlite'>[] {
    return [this.db.insert(games).values(toRow(game)), ...this.genreStatements(game)];
  }

  /**
   * Statements that insert or update a game and replace its genres.
   * An UPDATE, not INSERT OR REPLACE: a replace deletes the row and would cascade to game_genres.
   */
  private upsertStatements(game: Game): BatchItem<'sqlite'>[] {
    const row = toRow(game);
    return [
      this.db.insert(games).values(row).onConflictDoUpdate({ target: games.id, set: row }),
      this.db.delete(gameGenres).where(eq(gameGenres.gameId, game.id)),
      ...this.genreStatements(game),
    ];
  }

  /**
   * Statement that inserts the genres of a game with their position, if it has any
   */
  private genreStatements(game: Game): BatchItem<'sqlite'>[] {
    if (game.genreIds.length === 0) return [];
    return [
      this.db
        .insert(gameGenres)
        .values(game.genreIds.map((genreId, position) => ({ gameId: game.id, genreId, position }))),
    ];
  }
}

export { SqliteGameRepository };
