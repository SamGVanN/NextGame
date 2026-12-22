/*
 * Metadata fill
 * Runs the filling of missing metadata from one API, then walks the user through the games that
 * have several results, one at a time, and ends with a report of what is left to do by hand.
 * The results of the games to choose are kept in memory until the queue ends: a choice is applied
 * without calling the API again, and only its empty fields are filled.
 * A result that is another game of the library (same id) cannot be chosen: the use case marks the
 * ones taken when the search ends, the queue the ones its own choices take. A game whose results
 * are all taken is not shown: it is left to do.
 */

import type { UseCases } from '../../application/createUseCases';
import type { Logger } from '../../application/ports/Logger';
import type {
  FillReport,
  GameToChoose,
  OfferedCandidate,
} from '../../application/use-cases/fillMissingMetadata.useCase';
import type { MetadataProviderId } from '../../domain/types/GameMetadata';
import { describeError } from '../errors/describeError';
import type { Dictionary } from '../i18n/Dictionary';
import type { GamesStore } from './games.svelte';
import type { Notifications } from './notifications.svelte';

/**
 * Dependencies of the metadata fill
 * @interface
 */
interface MetadataFillDeps {
  useCases: Pick<UseCases, 'fillMissingMetadata'>;
  /** Applies a choice, then reads the lists again */
  games: Pick<GamesStore, 'applyMetadata' | 'refresh'>;
  notifications: Notifications;
  logger: Logger;
  t: Dictionary;
}

/** Why a game is left to complete by hand */
type ToDoReason =
  | 'no_result'
  | 'id_not_found'
  | 'in_library'
  | 'all_in_library'
  | 'skipped'
  | 'not_reviewed'
  | 'choice_failed';

/** A game left to complete by hand, and why */
interface ToDoGame {
  gameId: string;
  title: string;
  reason: ToDoReason;
  /** For in_library: the game of the library that already has the id of the result. Else null */
  existingTitle: string | null;
}

/** A game as the report names it */
interface NamedGame {
  gameId: string;
  title: string;
}

/**
 * What the filling did, once the queue of choices is over
 * @interface
 */
interface FillSummary {
  provider: MetadataProviderId;
  /** Games completed, by the filling or by a choice of the user */
  completed: NamedGame[];
  /** Games found whose result brought nothing new */
  unchanged: number;
  toDo: ToDoGame[];
  /** Games whose filling failed, with what to do */
  failed: (NamedGame & { message: string; action: string })[];
  /** The user stopped the search before the end */
  stopped: boolean;
  /** An error stopped the search; it was shown in a notification */
  interrupted: boolean;
  autoBackup: string | null;
}

/**
 * The games waiting for the user to choose their result
 * @interface
 */
interface ChoiceQueue {
  provider: MetadataProviderId;
  /** The game shown, and its results */
  current: GameToChoose;
  /** Its place in the queue, from 1 */
  position: number;
  total: number;
}

/**
 * Builds the metadata fill
 * @param deps Use case, games store, notifications, logger and dictionary
 */
function createMetadataFill(deps: MetadataFillDeps) {
  const { useCases, games, notifications, logger, t } = deps;
  let running = $state<MetadataProviderId | null>(null);
  let progress = $state.raw<{ done: number; total: number } | null>(null);
  let stopping = $state(false);
  let applying = $state(false);
  let queue = $state.raw<ChoiceQueue | null>(null);
  let summary = $state.raw<FillSummary | null>(null);
  let controller: AbortController | null = null;
  /** The report being built while the queue runs */
  let draft: FillSummary | null = null;
  let toChoose: GameToChoose[] = [];
  /** The ids taken by the choices of this queue, with the title of the game that took each */
  let taken = new Map<number, string>();

  /**
   * Logs the failure of one game. A ProviderError was logged by the provider already; a value
   * the domain refused is a failure the user cannot solve, logged as error.
   */
  function logFailure(provider: MetadataProviderId, title: string, error: Error): void {
    const level = describeError(error, t).log;
    if (level !== null) logger[level](`${error.name} while filling ${provider} metadata of "${title}": ${error.message}`);
  }

  /**
   * Logs a game left to do because its result is another game of the library: shown in the report,
   * so logged as info
   */
  function logInLibrary(provider: MetadataProviderId, game: ToDoGame): void {
    const existing = game.existingTitle === null ? 'every result' : `the result, as "${game.existingTitle}"`;
    logger.info(`Already in the library while filling ${provider} metadata of "${game.title}": ${existing}`);
  }

  /** Leaves a game to do by hand */
  function leave(report: FillSummary, game: ToDoGame): void {
    report.toDo.push(game);
    if (game.reason === 'in_library' || game.reason === 'all_in_library') logInLibrary(report.provider, game);
  }

  /** The summary of a report, before the queue */
  function summarize(report: FillReport): FillSummary {
    return {
      provider: report.provider,
      completed: report.filled.map(({ gameId, title }) => ({ gameId, title })),
      unchanged: report.unchanged,
      toDo: [],
      failed: report.failed.map(({ gameId, title, error }) => {
        const { message, action } = describeError(error, t);
        return { gameId, title, message, action };
      }),
      stopped: report.stopped,
      interrupted: report.error !== null,
      autoBackup: report.autoBackup,
    };
  }

  /**
   * Shows the first game from this place of the queue that still has a result to choose, or the
   * report when the queue is over. A result taken by a choice of the queue is marked; a game whose
   * results are all taken is left to do.
   */
  function showChoice(report: FillSummary, index: number): void {
    for (const [offset, game] of toChoose.slice(index).entries()) {
      const candidates = game.candidates.map((offer) => ({
        ...offer,
        takenBy: offer.takenBy ?? taken.get(offer.candidate.externalId) ?? null,
      }));
      if (candidates.some((offer) => offer.takenBy === null)) {
        const current = { ...game, candidates };
        queue = { provider: report.provider, current, position: index + offset + 1, total: toChoose.length };
        return;
      }
      leave(report, { gameId: game.gameId, title: game.title, reason: 'all_in_library', existingTitle: null });
    }
    summary = report;
    draft = null;
    queue = null;
    toChoose = [];
    taken = new Map();
  }

  /** Leaves the shown game to do by hand, and shows the next one */
  function pass(reason: ToDoReason): void {
    if (queue === null || draft === null) return;
    draft.toDo.push({ gameId: queue.current.gameId, title: queue.current.title, reason, existingTitle: null });
    showChoice(draft, queue.position);
  }

  return {
    /** The API being searched, null when no filling runs */
    get running(): MetadataProviderId | null {
      return running;
    },
    /** Games searched so far, out of the games to search; null before the first */
    get progress(): { done: number; total: number } | null {
      return progress;
    },
    /** The user asked to stop; the current game ends first */
    get stopping(): boolean {
      return stopping;
    },
    /** A choice is being applied */
    get applying(): boolean {
      return applying;
    },
    /** The game waiting for a choice, null when there is none */
    get queue(): ChoiceQueue | null {
      return queue;
    },
    /** What the filling did, shown until the user closes it */
    get summary(): FillSummary | null {
      return summary;
    },

    /**
     * Fills the empty fields of every game from one API. A failure is shown by the notifications;
     * the games with several results then wait for the user to choose.
     * @param provider The API
     */
    async start(provider: MetadataProviderId): Promise<void> {
      if (running !== null || queue !== null) return;
      running = provider;
      stopping = false;
      progress = null;
      summary = null;
      controller = new AbortController();
      const outcome = await notifications.attempt(() =>
        useCases.fillMissingMetadata(
          { provider },
          { signal: controller?.signal, onProgress: (done, total) => (progress = { done, total }) }
        )
      );
      running = null;
      progress = null;
      controller = null;
      await games.refresh();
      if (!outcome.ok) return;
      const report = outcome.value;
      for (const failed of report.failed) logFailure(provider, failed.title, failed.error);
      if (report.error !== null) notifications.error(report.error);
      if (report.total === 0) {
        notifications.info(t.fill.nothingToFill(t.providers[provider]));
        return;
      }
      const searched = report.filled.length + report.unchanged + report.toChoose.length;
      if (searched + report.skipped.length + report.failed.length === 0) return;
      draft = summarize(report);
      for (const { gameId, title, reason, existingTitle } of report.skipped) {
        leave(draft, { gameId, title, reason, existingTitle });
      }
      toChoose = report.toChoose;
      showChoice(draft, 0);
    },

    /** Stops the filling after the current game */
    stop(): void {
      if (controller === null) return;
      stopping = true;
      controller.abort();
    },

    /**
     * Applies the chosen result to the shown game, empty fields only, then shows the next game.
     * A result taken by another game is not applied. A failure is shown by the notifications, and
     * the game is left to do by hand.
     * @param offer One of the results of the shown game
     */
    async choose(offer: OfferedCandidate): Promise<void> {
      if (queue === null || draft === null || applying || offer.takenBy !== null) return;
      const { gameId, title } = queue.current;
      const { candidate } = offer;
      applying = true;
      const applied = await games.applyMetadata({ gameId, candidate, replace: [] });
      applying = false;
      if (!applied.ok) {
        pass('choice_failed');
        return;
      }
      draft.completed.push({ gameId, title });
      taken.set(candidate.externalId, title);
      showChoice(draft, queue.position);
    },

    /** Leaves the shown game as it is, and shows the next one */
    skip(): void {
      if (!applying) pass('skipped');
    },

    /** Ends the queue: the shown game and the next ones are left to do by hand */
    stopChoosing(): void {
      if (queue === null || draft === null || applying) return;
      for (const game of toChoose.slice(queue.position - 1)) {
        draft.toDo.push({ gameId: game.gameId, title: game.title, reason: 'not_reviewed', existingTitle: null });
      }
      showChoice(draft, toChoose.length);
    },

    /** The user has read the report */
    closeSummary(): void {
      summary = null;
    },
  };
}

type MetadataFill = ReturnType<typeof createMetadataFill>;

export { createMetadataFill };
export type { ChoiceQueue, FillSummary, MetadataFill, ToDoGame, ToDoReason };
