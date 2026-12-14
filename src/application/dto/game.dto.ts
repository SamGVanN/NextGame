/*
 * Game DTOs
 * Shape of the inputs of the game use cases. Zod checks the types only: the rules of
 * domain-model.md (UUID format, ranges, duplicates...) stay in the domain factories.
 */

import { z } from 'zod';
import { GAME_MODES } from '../../domain/value-objects/GameMode';
import { PLAY_STATUSES } from '../../domain/value-objects/PlayStatus';
import { RELEASE_STATES } from '../../domain/value-objects/ReleaseState';

const playStatusSchema = z.enum(PLAY_STATUSES);

/**
 * Descriptive fields of a game: everything but the id, the possession, the rank, the status
 * and the dates, which have their own use cases or are set by the application
 */
const descriptiveFieldsSchema = z.strictObject({
  title: z.string(),
  platformId: z.string().nullable(),
  sourceId: z.string().nullable(),
  genreIds: z.array(z.string()),
  gameModes: z.array(z.enum(GAME_MODES)),
  releaseState: z.enum(RELEASE_STATES),
  metascore: z.number().nullable(),
  hltbMain: z.number().nullable(),
  hltbMainExtra: z.number().nullable(),
  hltbCompletionist: z.number().nullable(),
  rating: z.number().nullable(),
  timePlayed: z.number().nullable(),
  notes: z.string(),
  coverUrl: z.string().nullable(),
  bannerUrl: z.string().nullable(),
  releaseDate: z.string().nullable(),
  rawgId: z.number().nullable(),
  igdbId: z.number().nullable(),
});

/** Changes of updateGame: any subset of the descriptive fields */
const gameChangesSchema = descriptiveFieldsSchema.partial();

/** addGame: title, possession, status and release state are required; the platform may wait */
const addGameSchema = gameChangesSchema.extend({
  title: z.string(),
  owned: z.boolean(),
  status: playStatusSchema,
  releaseState: z.enum(RELEASE_STATES),
});

const updateGameSchema = z.strictObject({ gameId: z.string(), changes: gameChangesSchema });

const gameIdSchema = z.strictObject({ gameId: z.string() });

const moveGameSchema = z.strictObject({ gameId: z.string(), newRank: z.number() });

/** The source is only given to a game that becomes owned (« Got it ») */
const setOwnedSchema = z.strictObject({
  gameId: z.string(),
  owned: z.boolean(),
  sourceId: z.string().nullable().optional(),
});

const setStatusSchema = z.strictObject({ gameId: z.string(), status: playStatusSchema });

const getRankingSchema = z.strictObject({ showFinished: z.boolean() });

type GameChanges = z.output<typeof gameChangesSchema>;

export {
  addGameSchema,
  gameChangesSchema,
  gameIdSchema,
  getRankingSchema,
  moveGameSchema,
  setOwnedSchema,
  setStatusSchema,
  updateGameSchema,
};
export type { GameChanges };
