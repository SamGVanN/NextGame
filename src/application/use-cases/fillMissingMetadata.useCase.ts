/*
 * fillMissingMetadata
 * Fills the empty fields of every game from one API, without asking for each game
 * (domain-model.md, « Remplissage en masse »). Each game that has a field this API can fill is
 * searched by its title, one after the other; the result is taken only when it designates the game
 * (findCandidateForGame). The other games are handed back: with their results, for the user to
 * choose from (no API call is needed to apply one), or with the reason they were skipped.
 * Nothing is ever replaced: only empty fields are filled. An automatic backup comes first.
 * A game is kept once in the library: a result whose id is the one of another game is never
 * applied. Found for a game, it leaves the game to do; offered to the user, it is marked.
 */

import type { z } from 'zod';
import { createGame, type Game } from '../../domain/entities/Game';
import { DuplicateGameError } from '../../domain/errors/DuplicateGameError';
import { ValidationError } from '../../domain/errors/ValidationError';
import { findCandidateForGame } from '../../domain/services/candidateMatch.service';
import { assertNotInLibrary, findSameGame } from '../../domain/services/duplicateGame.service';
import {
  ENRICHABLE_FIELDS,
  hasFieldToFill,
  pickEnrichment,
  proposeMetadata,
  type EnrichableField,
} from '../../domain/services/enrichment.service';
import type { MetadataProviderId } from '../../domain/types/GameMetadata';
import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
import type { UseCaseDependencies } from '../dependencies';
import { fillMissingMetadataSchema } from '../dto/metadata.dto';
import { parseInput } from '../dto/parseInput';
import { ProviderError } from '../errors/ProviderError';
import { createAutoBackup } from '../services/autoBackup.service';

type FillMissingMetadataInput = z.input<typeof fillMissingMetadataSchema>;

/** Pause between two searches: IGDB accepts 4 requests per second */
const PAUSE_BETWEEN_SEARCHES_MS = 250;

/**
 * Why a game was not completed and cannot be chosen from results: no result; its id not found
 * again; the result found is another game of the library (same id); every result is one
 */
type FillSkipReason = 'no_result' | 'id_not_found' | 'in_library' | 'all_in_library';

/** A game, as the report names it */
interface ReportedGame {
  gameId: string;
  title: string;
}

/** A game whose empty fields were filled */
interface FilledGame extends ReportedGame {
  fields: EnrichableField[];
}

/** A result offered to the user */
interface OfferedCandidate {
  candidate: MetadataCandidate;
  /** The title of the game of the library that already has its id: it cannot be chosen. Null if none */
  takenBy: string | null;
}

/** A game with several results and none that designates it: the user chooses */
interface GameToChoose extends ReportedGame {
  candidates: OfferedCandidate[];
}

/** A game left as it was, and why */
interface SkippedGame extends ReportedGame {
  reason: FillSkipReason;
  /** For in_library: the title of the game of the library that already has the id. Else null */
  existingTitle: string | null;
}

/** A game whose filling failed: an unexpected answer of the API, or a value the domain refused */
interface FailedGame extends ReportedGame {
  error: Error;
}

/**
 * What the filling did
 * @interface
 */
interface FillReport {
  provider: MetadataProviderId;
  /** Games with a field this API can fill: the ones to search */
  total: number;
  filled: FilledGame[];
  /** Games found whose result brought nothing new */
  unchanged: number;
  toChoose: GameToChoose[];
  skipped: SkippedGame[];
  failed: FailedGame[];
  /** The user stopped the filling before the end */
  stopped: boolean;
  /**
   * The error that stopped the filling: missing or refused keys, API out of reach, or a failure of
   * the application itself. The games done before it keep what they got. Null if none.
   */
  error: Error | null;
  /** The automatic backup made before any change, null when no game had anything to fill */
  autoBackup: string | null;
}

/**
 * How the caller follows and stops the filling
 * @interface
 */
interface FillOptions {
  /** Called before the first game and after each one */
  onProgress?: (done: number, total: number) => void;
  /** Aborting it stops the filling after the current game */
  signal?: AbortSignal;
}

/** Waits between two searches */
type Pause = () => Promise<void>;

const defaultPause: Pause = () => new Promise((resolve) => setTimeout(resolve, PAUSE_BETWEEN_SEARCHES_MS));

/**
 * Tells whether a failure concerns one game only, so the filling may go on: an answer the
 * application does not understand, or a value the domain refuses. Missing or refused keys and an
 * API out of reach would fail for every game; any other error is a failure of the application.
 */
function concernsOneGame(error: unknown): boolean {
  if (error instanceof ProviderError) return error.kind === 'unexpected_response';
  return error instanceof ValidationError;
}

/** The id a result would give the game, as the uniqueness of a game compares it */
function identityOf(candidate: MetadataCandidate): { rawgId: number } | { igdbId: number } {
  return candidate.provider === 'rawg' ? { rawgId: candidate.externalId } : { igdbId: candidate.externalId };
}

/** An error as the report keeps it */
function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

/**
 * Builds the fillMissingMetadata use case
 * @param deps Games, APIs, snapshots, backups and clock
 * @param pause Waits between two searches; the tests do not wait
 */
function makeFillMissingMetadata(
  deps: Pick<UseCaseDependencies, 'games' | 'rawg' | 'igdb' | 'snapshots' | 'backups' | 'now'>,
  pause: Pause = defaultPause
) {
  /**
   * Fills the game with the result found for it, if it brings something
   * @returns The fields filled, empty if nothing was new
   * @throws {DuplicateGameError} If another game already has the id of the result: the same game
   * @throws {ValidationError} If a value breaks a rule of the domain
   */
  async function fill(game: Game, candidate: MetadataCandidate): Promise<EnrichableField[]> {
    const changes = pickEnrichment(game, proposeMetadata(candidate), []);
    const fields = ENRICHABLE_FIELDS.filter((field) => field in changes);
    if (fields.length === 0) return [];
    // As in applyMetadata: the id of the result must not be the one of another game
    if (changes.rawgId !== undefined || changes.igdbId !== undefined) {
      assertNotInLibrary(await deps.games.findAll(), { rawgId: changes.rawgId, igdbId: changes.igdbId }, game.id);
    }
    // Rebuilt through createGame() so that every rule is checked again on the result
    await deps.games.save(createGame({ ...game, ...changes, updatedAt: deps.now() }));
    return fields;
  }

  /**
   * Searches and completes every game that has an empty field this API can fill
   * @param input The API
   * @param options Progress and stop
   * @returns The report; a failure that stops the filling is in it, not thrown
   * @throws {ValidationError} If the input is malformed
   * @throws {Error} If the games cannot be read or the automatic backup fails: nothing is changed.
   *   If they cannot be read at the end, to mark the results to choose, the games completed keep
   *   what they got.
   */
  return async function fillMissingMetadata(
    input: FillMissingMetadataInput,
    options: FillOptions = {}
  ): Promise<FillReport> {
    const { provider } = parseInput(fillMissingMetadataSchema, input);
    const api = provider === 'rawg' ? deps.rawg : deps.igdb;
    const idField = provider === 'rawg' ? 'rawgId' : 'igdbId';
    const targets = (await deps.games.findAll())
      .filter((game) => hasFieldToFill(game, provider))
      .sort((a, b) => a.title.localeCompare(b.title, 'fr'));
    const report: FillReport = {
      provider,
      total: targets.length,
      filled: [],
      unchanged: 0,
      toChoose: [],
      skipped: [],
      failed: [],
      stopped: false,
      error: null,
      autoBackup: null,
    };
    if (targets.length === 0) return report;
    report.autoBackup = await createAutoBackup(deps);
    options.onProgress?.(0, targets.length);
    const waiting: (ReportedGame & { candidates: MetadataCandidate[] })[] = [];

    for (const [index, target] of targets.entries()) {
      if (options.signal?.aborted === true) {
        report.stopped = true;
        break;
      }
      if (index > 0) await pause();
      const named = { gameId: target.id, title: target.title };
      try {
        const candidates = await api.search(target.title);
        // Read again: the user may have changed the game while the previous ones were searched
        const game = await deps.games.findById(target.id);
        // A game deleted meanwhile is left out: there is nothing to complete any more
        if (game !== null) {
          const candidate = findCandidateForGame(game, provider, candidates);
          if (candidate !== null) {
            const fields = await fill(game, candidate);
            if (fields.length > 0) report.filled.push({ ...named, fields });
            else report.unchanged++;
          } else if (game[idField] !== null) {
            report.skipped.push({ ...named, reason: 'id_not_found', existingTitle: null });
          } else if (candidates.length === 0) {
            report.skipped.push({ ...named, reason: 'no_result', existingTitle: null });
          } else {
            waiting.push({ ...named, candidates });
          }
        }
      } catch (caught) {
        if (caught instanceof DuplicateGameError) {
          // The result found is another game of the library: the same game, entered twice
          report.skipped.push({ ...named, reason: 'in_library', existingTitle: caught.existingTitle });
        } else if (concernsOneGame(caught)) {
          report.failed.push({ ...named, error: asError(caught) });
        } else {
          report.error = asError(caught);
          break;
        }
      }
      options.onProgress?.(index + 1, targets.length);
    }

    // Marked once every game is searched: a game completed after this one was put aside may have
    // taken the id of one of its results
    const library = waiting.length === 0 ? [] : await deps.games.findAll();
    for (const { candidates, ...named } of waiting) {
      const offered = candidates.map((candidate) => ({
        candidate,
        takenBy: findSameGame(library, identityOf(candidate), named.gameId)?.game.title ?? null,
      }));
      if (offered.every((offer) => offer.takenBy !== null)) {
        report.skipped.push({ ...named, reason: 'all_in_library', existingTitle: null });
      } else {
        report.toChoose.push({ ...named, candidates: offered });
      }
    }
    return report;
  };
}

export { PAUSE_BETWEEN_SEARCHES_MS, makeFillMissingMetadata };
export type {
  FailedGame,
  FillMissingMetadataInput,
  FillOptions,
  FillReport,
  FillSkipReason,
  FilledGame,
  GameToChoose,
  OfferedCandidate,
  SkippedGame,
};
