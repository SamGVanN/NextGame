/*
 * Games
 * The two lists and the ranking, as the use cases give them, and the actions on games. No rule
 * here: the use cases apply them, then both views are read again.
 */

import type { UseCases } from '../../application/createUseCases';
import type { Game } from '../../domain/entities/Game';
import type { GameEdit } from '../forms/gameForm';
import type { GameLists } from '../../application/use-cases/listGames.useCase';
import type { Ranking } from '../../application/use-cases/getRanking.useCase';
import type { Attempt, Notifications } from './notifications.svelte';

type GameUseCases = Pick<
  UseCases,
  | 'listGames'
  | 'getRanking'
  | 'addGame'
  | 'updateGame'
  | 'deleteGame'
  | 'moveGame'
  | 'setOwned'
  | 'setStatus'
  | 'applyMetadata'
>;

/**
 * Dependencies of the games store
 * @interface
 */
interface GamesDeps {
  useCases: GameUseCases;
  notifications: Notifications;
}

/**
 * Builds the games store
 * @param deps Use cases and notifications
 */
function createGamesStore(deps: GamesDeps) {
  const { useCases, notifications } = deps;
  // Raw state: the use cases give immutable objects, replaced as a whole after each read
  let lists = $state.raw<GameLists | null>(null);
  let ranking = $state.raw<Ranking | null>(null);
  let showFinished = $state(false);

  /**
   * Reads both lists and the ranking again
   * @returns False if the read failed (the error is shown)
   */
  async function refresh(): Promise<boolean> {
    const read = await notifications.attempt(() =>
      Promise.all([useCases.listGames(), useCases.getRanking({ showFinished })])
    );
    if (read.ok) [lists, ranking] = read.value;
    return read.ok;
  }

  /**
   * Runs a use case that changes games, then reads the views again, even after a failure: what is
   * shown must match what is stored
   */
  async function change<T>(action: () => Promise<T>): Promise<Attempt<T>> {
    const outcome = await notifications.attempt(action);
    await refresh();
    return outcome;
  }

  /** Every game of both lists, as last read */
  function allGames(): Game[] {
    if (lists === null) return [];
    return [lists.owned.ranked, lists.owned.unranked, lists.wishlist.ranked, lists.wishlist.unranked].flat();
  }

  /**
   * Saves the sheet of a game: possession, then status, then the other fields, each by its use
   * case. Not atomic: it stops at the first failure, which is shown; what was saved before stays
   * saved, and the views read again show it.
   * @param gameId The game
   * @param edit What changed, from gameEdit()
   */
  async function saveGame(gameId: string, edit: GameEdit): Promise<boolean> {
    const outcome = await notifications.attempt(async () => {
      // setOwned first: a game leaving the owned list loses its source, a game joining it can then get one
      if (edit.owned !== undefined) await useCases.setOwned({ gameId, owned: edit.owned });
      if (edit.status !== undefined) await useCases.setStatus({ gameId, status: edit.status });
      if (Object.keys(edit.changes).length > 0) await useCases.updateGame({ gameId, changes: edit.changes });
    });
    await refresh();
    return outcome.ok;
  }

  return {
    /** Both lists; null until the first read succeeds */
    get lists() {
      return lists;
    },
    /** The ranking; null until the first read succeeds */
    get ranking() {
      return ranking;
    },
    /** Whether the ranking includes the finished and abandoned games */
    get showFinished() {
      return showFinished;
    },
    async setShowFinished(value: boolean): Promise<boolean> {
      showFinished = value;
      return refresh();
    },
    refresh,
    /**
     * A game of the lists as last read, ranked or not
     * @param gameId The game
     * @returns Null if the lists do not have it
     */
    find(gameId: string): Game | null {
      return allGames().find((game) => game.id === gameId) ?? null;
    },
    /** Every game of both lists, ranked or not; empty until the first read succeeds */
    get all(): Game[] {
      return allGames();
    },
    saveGame,
    addGame: (input: Parameters<GameUseCases['addGame']>[0]) => change(() => useCases.addGame(input)),
    updateGame: (input: Parameters<GameUseCases['updateGame']>[0]) => change(() => useCases.updateGame(input)),
    deleteGame: (input: Parameters<GameUseCases['deleteGame']>[0]) => change(() => useCases.deleteGame(input)),
    moveGame: (input: Parameters<GameUseCases['moveGame']>[0]) => change(() => useCases.moveGame(input)),
    setOwned: (input: Parameters<GameUseCases['setOwned']>[0]) => change(() => useCases.setOwned(input)),
    setStatus: (input: Parameters<GameUseCases['setStatus']>[0]) => change(() => useCases.setStatus(input)),
    applyMetadata: (input: Parameters<GameUseCases['applyMetadata']>[0]) => change(() => useCases.applyMetadata(input)),
  };
}

type GamesStore = ReturnType<typeof createGamesStore>;

export { createGamesStore };
export type { GamesStore, GameUseCases };
