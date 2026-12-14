/*
 * Game form
 * The values of the game sheet as the user edits them, and what the use cases receive. Durations
 * are typed in hours and sent in minutes. No rule of the domain here: the use cases check every
 * value, this module only converts and tells what changed.
 */

import { gameChangesSchema, type GameChanges } from '../../application/dto/game.dto';
import type { AddGameInput } from '../../application/use-cases/addGame.useCase';
import type { Game } from '../../domain/entities/Game';
import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
import type { GameMode } from '../../domain/value-objects/GameMode';
import type { PlayStatus } from '../../domain/value-objects/PlayStatus';
import type { ReleaseState } from '../../domain/value-objects/ReleaseState';
import { hoursToMinutes, minutesToHours } from '../format/duration';

/**
 * The fields of the game sheet
 * @interface
 */
interface GameFormValues {
  title: string;
  owned: boolean;
  status: PlayStatus;
  /** Null until the user picks one: the platform may wait */
  platformId: string | null;
  sourceId: string | null;
  genreIds: string[];
  gameModes: GameMode[];
  releaseState: ReleaseState;
  metascore: number | null;
  /** Durations and time played in decimal hours */
  hltbMain: number | null;
  hltbMainExtra: number | null;
  hltbCompletionist: number | null;
  rating: number | null;
  timePlayed: number | null;
  notes: string;
  /** '' when empty, as the text inputs give it */
  coverUrl: string;
  bannerUrl: string;
  /** ISO YYYY-MM-DD, '' when empty */
  releaseDate: string;
  rawgId: number | null;
  igdbId: number | null;
}

/**
 * What saving the sheet of an existing game sends: the possession and the status have their own
 * use cases, the other fields go to updateGame. Only what changed is present.
 * @interface
 */
interface GameEdit {
  owned?: boolean;
  status?: PlayStatus;
  changes: GameChanges;
}

/** The descriptive fields, as updateGame and addGame receive them */
type DescriptiveFields = Required<GameChanges>;

/**
 * A text input value, or null if it is empty
 */
function textOrNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * The fields of a new game
 * @param owned The list the game is added to
 * @param title The title already typed
 */
function newGameForm(owned: boolean, title = ''): GameFormValues {
  return {
    title,
    owned,
    status: 'todo',
    platformId: null,
    sourceId: null,
    genreIds: [],
    gameModes: [],
    releaseState: 'released',
    metascore: null,
    hltbMain: null,
    hltbMainExtra: null,
    hltbCompletionist: null,
    rating: null,
    timePlayed: null,
    notes: '',
    coverUrl: '',
    bannerUrl: '',
    releaseDate: '',
    rawgId: null,
    igdbId: null,
  };
}

/**
 * The fields of a stored game
 * @param game The game
 */
function formFromGame(game: Game): GameFormValues {
  return {
    title: game.title,
    owned: game.owned,
    status: game.status,
    platformId: game.platformId,
    sourceId: game.sourceId,
    genreIds: [...game.genreIds],
    gameModes: [...game.gameModes],
    releaseState: game.releaseState,
    metascore: game.metascore,
    hltbMain: minutesToHours(game.hltbMain),
    hltbMainExtra: minutesToHours(game.hltbMainExtra),
    hltbCompletionist: minutesToHours(game.hltbCompletionist),
    rating: game.rating,
    timePlayed: minutesToHours(game.timePlayed),
    notes: game.notes,
    coverUrl: game.coverUrl ?? '',
    bannerUrl: game.bannerUrl ?? '',
    releaseDate: game.releaseDate ?? '',
    rawgId: game.rawgId,
    igdbId: game.igdbId,
  };
}

/**
 * The fields of a new game, filled from the search result the user chose. Only for a new game,
 * whose fields are still empty: an existing game goes through applyMetadata, which never replaces
 * a value unless the user ticks it.
 * @param form The new game, as typed so far
 * @param candidate The chosen result
 */
function formFromCandidate(form: GameFormValues, candidate: MetadataCandidate): GameFormValues {
  return {
    ...form,
    title: candidate.title,
    metascore: candidate.metascore,
    coverUrl: candidate.coverUrl ?? '',
    bannerUrl: candidate.bannerUrl ?? '',
    releaseDate: candidate.releaseDate ?? '',
    releaseState: candidate.releaseState ?? form.releaseState,
    rawgId: candidate.provider === 'rawg' ? candidate.externalId : form.rawgId,
    igdbId: candidate.provider === 'igdb' ? candidate.externalId : form.igdbId,
  };
}

/**
 * Tells whether the sheet can be saved: only the title is required, the platform may wait
 * @param values The fields
 */
function isComplete(values: GameFormValues): boolean {
  return values.title.trim() !== '';
}

/**
 * The descriptive fields to send; a game that is not owned has no source
 */
function descriptiveFields(values: GameFormValues): DescriptiveFields {
  return {
    title: values.title,
    platformId: values.platformId,
    sourceId: values.owned ? values.sourceId : null,
    genreIds: [...values.genreIds],
    gameModes: [...values.gameModes],
    releaseState: values.releaseState,
    metascore: values.metascore,
    hltbMain: hoursToMinutes(values.hltbMain),
    hltbMainExtra: hoursToMinutes(values.hltbMainExtra),
    hltbCompletionist: hoursToMinutes(values.hltbCompletionist),
    rating: values.rating,
    timePlayed: hoursToMinutes(values.timePlayed),
    notes: values.notes,
    coverUrl: textOrNull(values.coverUrl),
    bannerUrl: textOrNull(values.bannerUrl),
    releaseDate: textOrNull(values.releaseDate),
    rawgId: values.rawgId,
    igdbId: values.igdbId,
  };
}

/**
 * The input of addGame
 * @param values The fields of the new game
 * @returns Null if the title is missing
 */
function toAddGameInput(values: GameFormValues): AddGameInput | null {
  if (!isComplete(values)) return null;
  return { ...descriptiveFields(values), owned: values.owned, status: values.status };
}

/**
 * Tells whether two lists hold the same values, in any order
 */
function sameMembers(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value) => b.includes(value));
}

/**
 * Tells whether a field of the sheet differs from the stored game
 */
function differs(stored: unknown, edited: unknown): boolean {
  if (Array.isArray(stored) && Array.isArray(edited)) return !sameMembers(stored, edited);
  return stored !== edited;
}

/**
 * What changed between a stored game and its sheet
 * @param game The stored game
 * @param values The fields of its sheet
 */
function gameEdit(game: Game, values: GameFormValues): GameEdit {
  const fields = descriptiveFields(values);
  const changes: GameChanges = {};
  // The keys of the schema of updateGame: every descriptive field, typed
  for (const key of gameChangesSchema.keyof().options) {
    if (differs(game[key], fields[key])) Object.assign(changes, { [key]: fields[key] });
  }
  return {
    ...(values.owned !== game.owned && { owned: values.owned }),
    ...(values.status !== game.status && { status: values.status }),
    changes,
  };
}

/**
 * Tells whether an edit changes nothing
 * @param edit The output of gameEdit
 */
function isEmptyEdit(edit: GameEdit): boolean {
  return edit.owned === undefined && edit.status === undefined && Object.keys(edit.changes).length === 0;
}

export { formFromCandidate, formFromGame, gameEdit, isComplete, isEmptyEdit, newGameForm, toAddGameInput };
export type { GameEdit, GameFormValues };
