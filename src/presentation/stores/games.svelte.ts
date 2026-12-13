/*
 * Games
 * The two lists and the ranking, as the use cases give them, and the actions on games. No rule
 * here: the use cases apply them, then both views are read again.
 */

import type { UseCases } from '../../application/createUseCases';
import type { GameLists } from '../../application/use-cases/listGames.useCase';
import type { Ranking } from '../../application/use-cases/getRanking.useCase';
import type { Attempt, Notifications } from './notifications.svelte';

type GameUseCases = Pick<
  UseCases,
  'listGames' | 'getRanking' | 'addGame' | 'updateGame' | 'deleteGame' | 'moveGame' | 'setOwned' | 'setStatus'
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
    addGame: (input: Parameters<GameUseCases['addGame']>[0]) => change(() => useCases.addGame(input)),
    updateGame: (input: Parameters<GameUseCases['updateGame']>[0]) => change(() => useCases.updateGame(input)),
    deleteGame: (input: Parameters<GameUseCases['deleteGame']>[0]) => change(() => useCases.deleteGame(input)),
    moveGame: (input: Parameters<GameUseCases['moveGame']>[0]) => change(() => useCases.moveGame(input)),
    setOwned: (input: Parameters<GameUseCases['setOwned']>[0]) => change(() => useCases.setOwned(input)),
    setStatus: (input: Parameters<GameUseCases['setStatus']>[0]) => change(() => useCases.setStatus(input)),
  };
}

type GamesStore = ReturnType<typeof createGamesStore>;

export { createGamesStore };
export type { GamesStore, GameUseCases };
