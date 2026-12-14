/*
 * Game Entity
 * A video game of the backlog, owned or on the wish list.
 * The single description of its fields and rules is docs/REFERENCE/domain-model.md.
 */

import { createManualRank, type ManualRank } from '../value-objects/ManualRank';
import { createMetascore, type Metascore } from '../value-objects/Metascore';
import { createMinutes, type Minutes } from '../value-objects/Minutes';
import { createPersonalRating, type PersonalRating } from '../value-objects/PersonalRating';
import { isGameMode, type GameMode } from '../value-objects/GameMode';
import { isPlayStatus, isRankableStatus, type PlayStatus } from '../value-objects/PlayStatus';
import { isReleaseState, type ReleaseState } from '../value-objects/ReleaseState';
import { MIN_EXTERNAL_ID } from '../constants';
import { ValidationError } from '../errors/ValidationError';
import { isIsoDate, isUuidV4 } from '../validation/formats';

/**
 * A video game of the backlog
 * @interface
 */
interface Game {
  id: string;                          // UUID v4
  title: string;                       // Trimmed, non-empty
  owned: boolean;                      // true = owned, false = wish list
  manualRank: ManualRank | null;       // null if and only if the status is not rankable
  platformId: string | null;           // ReferenceItem of the platform list, null until chosen
  sourceId: string | null;             // ReferenceItem of the source list, null when not owned
  genreIds: string[];                  // ReferenceItems of the genre list, no duplicate
  gameModes: GameMode[];               // No duplicate
  status: PlayStatus;                  // Player's progress
  releaseState: ReleaseState;          // Availability
  metascore: Metascore | null;
  hltbMain: Minutes | null;
  hltbMainExtra: Minutes | null;
  hltbCompletionist: Minutes | null;
  rating: PersonalRating | null;
  timePlayed: Minutes | null;
  notes: string;
  coverUrl: string | null;             // Portrait image
  bannerUrl: string | null;            // Landscape image
  releaseDate: string | null;          // ISO YYYY-MM-DD
  rawgId: number | null;
  igdbId: number | null;
  createdAt: Date;
  updatedAt: Date;
}

/** A game that takes part in the ranking: rankable status, hence a manual rank */
type RankableGame = Game & { manualRank: ManualRank };

/** Parameters of createGame(): optional fields default to null, empty lists or '' */
interface CreateGameParams {
  id: string;
  title: string;
  owned: boolean;
  manualRank: ManualRank | null;
  platformId?: string | null;
  sourceId?: string | null;
  genreIds?: readonly string[];
  gameModes?: readonly GameMode[];
  status: PlayStatus;
  releaseState: ReleaseState;
  metascore?: Metascore | null;
  hltbMain?: Minutes | null;
  hltbMainExtra?: Minutes | null;
  hltbCompletionist?: Minutes | null;
  rating?: PersonalRating | null;
  timePlayed?: Minutes | null;
  notes?: string;
  coverUrl?: string | null;
  bannerUrl?: string | null;
  releaseDate?: string | null;
  rawgId?: number | null;
  igdbId?: number | null;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Checks a list of references or codes
 * @throws {ValidationError} If an entry is invalid or appears twice
 */
function assertList(label: string, values: readonly string[], isValid: (value: string) => boolean): void {
  const invalid = values.find((value) => !isValid(value));
  if (invalid !== undefined) throw new ValidationError(`Invalid ${label}: ${invalid}`);
  if (new Set(values).size !== values.length) throw new ValidationError(`Duplicate ${label}`);
}

/**
 * Checks an optional external API identifier
 * @throws {ValidationError} If the value is not null and not an integer ≥ 1
 */
function validateExternalId(label: string, value: number | null): number | null {
  if (value !== null && (!Number.isInteger(value) || value < MIN_EXTERNAL_ID)) {
    throw new ValidationError(`${label} must be an integer ≥ ${MIN_EXTERNAL_ID}, got ${value}`);
  }
  return value;
}

/**
 * Creates a new Game instance
 * @param params Game parameters
 * @returns Game instance
 * @throws {ValidationError} If any invariant of domain-model.md is violated
 */
function createGame(params: CreateGameParams): Game {
  // Branded values can still arrive unchecked from storage or a backup file, so every invariant
  // is re-checked here rather than trusted from the types alone.
  if (!isUuidV4(params.id)) throw new ValidationError(`Id must be a UUID v4, got ${params.id}`);
  const title = params.title.trim();
  if (title === '') throw new ValidationError('Title is required');

  if (!isPlayStatus(params.status)) throw new ValidationError(`Invalid play status: ${params.status}`);
  if (!isReleaseState(params.releaseState)) {
    throw new ValidationError(`Invalid release state: ${params.releaseState}`);
  }
  let manualRank: ManualRank | null = null;
  if (isRankableStatus(params.status)) {
    if (params.manualRank === null) throw new ValidationError(`A ${params.status} game needs a manual rank`);
    manualRank = createManualRank(params.manualRank);
  } else if (params.manualRank !== null) {
    throw new ValidationError(`A ${params.status} game is not ranked: its manual rank must be null`);
  }

  const platformId = params.platformId ?? null;
  if (platformId !== null && !isUuidV4(platformId)) throw new ValidationError(`Invalid platform id: ${platformId}`);
  const sourceId = params.sourceId ?? null;
  if (sourceId !== null) {
    if (!params.owned) throw new ValidationError('A game that is not owned has no source');
    if (!isUuidV4(sourceId)) throw new ValidationError(`Invalid source id: ${sourceId}`);
  }
  const genreIds = [...(params.genreIds ?? [])];
  assertList('genre id', genreIds, isUuidV4);
  const gameModes = [...(params.gameModes ?? [])];
  assertList('game mode', gameModes, isGameMode);

  const releaseDate = params.releaseDate ?? null;
  if (releaseDate !== null && !isIsoDate(releaseDate)) {
    throw new ValidationError(`Release date must be an existing YYYY-MM-DD date, got ${releaseDate}`);
  }

  const now = new Date();
  // `??` and not `||`: 0 is a valid metascore, duration or rating, it must not become null
  return {
    id: params.id,
    title,
    owned: params.owned,
    manualRank,
    platformId,
    sourceId,
    genreIds,
    gameModes,
    status: params.status,
    releaseState: params.releaseState,
    metascore: createMetascore(params.metascore ?? null),
    hltbMain: createMinutes(params.hltbMain ?? null),
    hltbMainExtra: createMinutes(params.hltbMainExtra ?? null),
    hltbCompletionist: createMinutes(params.hltbCompletionist ?? null),
    rating: createPersonalRating(params.rating ?? null),
    timePlayed: createMinutes(params.timePlayed ?? null),
    notes: params.notes ?? '',
    coverUrl: params.coverUrl ?? null,
    bannerUrl: params.bannerUrl ?? null,
    releaseDate,
    rawgId: validateExternalId('RAWG id', params.rawgId ?? null),
    igdbId: validateExternalId('IGDB id', params.igdbId ?? null),
    createdAt: params.createdAt ?? now,
    updatedAt: params.updatedAt ?? now,
  };
}

/**
 * Tells whether a game takes part in the ranking, based on its status.
 * Doubles as a type guard so that callers get a non-null manual rank.
 * @param game The game to check
 * @throws {ValidationError} If the status is rankable but the manual rank is missing (corrupted data)
 */
function isRankableGame(game: Game): game is RankableGame {
  if (!isRankableStatus(game.status)) return false;
  if (game.manualRank === null) {
    throw new ValidationError(`Corrupted game ${game.id}: ${game.status} but without manual rank`);
  }
  return true;
}

export { createGame, isRankableGame };
export type { CreateGameParams, Game, RankableGame };
