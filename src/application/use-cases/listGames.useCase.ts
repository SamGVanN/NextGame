/*
 * listGames
 * The two lists, owned games and wish list, sorted by manual rank. This is not the ranking
 * (ranking.service.ts): each list keeps its own order.
 */

import { isRankableGame, type Game, type RankableGame } from '../../domain/entities/Game';
import type { UseCaseDependencies } from '../dependencies';

/**
 * One list
 * @interface
 */
interface GameList {
  /** Rankable games by manual rank: the ones that can be dragged and dropped */
  ranked: RankableGame[];
  /** Finished and abandoned games, by title */
  unranked: Game[];
}

/**
 * Both lists
 * @interface
 */
interface GameLists {
  owned: GameList;
  wishlist: GameList;
}

/**
 * Splits the games of one list
 * @param games All games
 * @param owned The list
 * @throws {ValidationError} If a rankable game has no rank (corrupted data)
 */
function listOf(games: readonly Game[], owned: boolean): GameList {
  const members = games.filter((game) => game.owned === owned);
  return {
    ranked: members
      .filter(isRankableGame)
      .sort((a, b) => a.manualRank - b.manualRank || a.title.localeCompare(b.title)),
    unranked: members.filter((game) => !isRankableGame(game)).sort((a, b) => a.title.localeCompare(b.title)),
  };
}

/**
 * Builds the listGames use case
 * @param deps Ports
 */
function makeListGames(deps: Pick<UseCaseDependencies, 'games'>) {
  /**
   * Lists the games of both lists
   * @throws {ValidationError} If a rankable game has no rank (corrupted data)
   */
  return async function listGames(): Promise<GameLists> {
    const games = await deps.games.findAll();
    return { owned: listOf(games, true), wishlist: listOf(games, false) };
  };
}

export { makeListGames };
export type { GameList, GameLists };
