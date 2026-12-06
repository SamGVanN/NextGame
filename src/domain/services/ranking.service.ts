/*
 * Ranking Service
 * Provides functionality to rank games based on manual rank and ownership status
 */

import type { Game } from '../entities/Game';
import type { RankedGame } from '../types/RankedGame';

/**
 * Ranks games based on manual rank and ownership status
 *
 * The ranking algorithm is as follows:
 * 1. Calculate finalScore = manualRank * (owned ? 1 : 2)
 * 2. Sort by finalScore ascending
 * 3. For games with equal finalScore:
 *    a. Owned games come before unowned games
 *    b. Sort alphabetically by title
 *
 * @param games The list of games to rank
 * @returns Ranked games sorted by final score
 */
function rankGames(games: Game[]): RankedGame[] {
  // Calculate final score for each game
  const rankedGames: RankedGame[] = games.map(game => ({
    game,
    finalScore: game.manualRank * (game.owned ? 1 : 2),
    position: 0, // Will be set after sorting
  }));

  // Sort by finalScore ascending, then by owned (true first), then by title
  rankedGames.sort((a, b) => {
    if (a.finalScore !== b.finalScore) {
      return a.finalScore - b.finalScore;
    }
    if (a.game.owned !== b.game.owned) {
      return a.game.owned ? -1 : 1;
    }
    return a.game.title.localeCompare(b.game.title);
  });

  // Set position (1-based index)
  return rankedGames.map((rankedGame, index) => ({
    ...rankedGame,
    position: index + 1,
  }));
}

export { rankGames };