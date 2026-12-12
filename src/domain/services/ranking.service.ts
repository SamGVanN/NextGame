/*
 * Ranking Service
 * The only place where the ranking is computed (docs/REFERENCE/ranking-rules.md)
 */

import { isRankableGame, type Game } from '../entities/Game';
import type { RankedGame } from '../types/RankedGame';

/**
 * Ranks the rankable games of both lists (owned and wish list)
 *
 * 1. Finished and abandoned games are left out.
 * 2. finalScore = manualRank * (owned ? 1 : 2), lowest first.
 * 3. Equal scores: owned games first, then alphabetical title.
 *
 * Pure function: the input is never modified.
 *
 * @param games The games to rank
 * @returns Rankable games sorted by final score, with their 1-based position
 * @throws {ValidationError} If a rankable game has no manual rank (corrupted data)
 */
function rankGames(games: readonly Game[]): RankedGame[] {
  return games
    .filter(isRankableGame)
    .map((game) => ({ game, finalScore: game.manualRank * (game.owned ? 1 : 2) }))
    // A single comparator: chaining two sort() calls would let the second undo the first
    .sort(
      (a, b) =>
        a.finalScore - b.finalScore ||
        Number(b.game.owned) - Number(a.game.owned) ||
        a.game.title.localeCompare(b.game.title)
    )
    .map((entry, index) => ({ ...entry, position: index + 1 }));
}

export { rankGames };
