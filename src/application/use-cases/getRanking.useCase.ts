/*
 * getRanking
 * The ranking of docs/REFERENCE/ranking-rules.md, computed by ranking.service.ts only, with the
 * finished and abandoned games in a separate section on demand.
 */

import type { z } from 'zod';
import type { Game } from '../../domain/entities/Game';
import { rankGames } from '../../domain/services/ranking.service';
import type { RankedGame } from '../../domain/types/RankedGame';
import { isRankableStatus } from '../../domain/value-objects/PlayStatus';
import type { UseCaseDependencies } from '../dependencies';
import { getRankingSchema } from '../dto/game.dto';
import { parseInput } from '../dto/parseInput';

type GetRankingInput = z.input<typeof getRankingSchema>;

/**
 * The ranking view
 * @interface
 */
interface Ranking {
  /** Rankable games of both lists, in ranking order */
  ranked: RankedGame[];
  /** Finished and abandoned games by title, without position; empty unless asked for */
  finished: Game[];
}

/**
 * Builds the getRanking use case
 * @param deps Ports
 */
function makeGetRanking(deps: Pick<UseCaseDependencies, 'games'>) {
  /**
   * Ranks the games
   * @param input showFinished: true to add the finished and abandoned games
   * @throws {ValidationError} If a rankable game has no rank (corrupted data)
   */
  return async function getRanking(input: GetRankingInput): Promise<Ranking> {
    const { showFinished } = parseInput(getRankingSchema, input);
    const games = await deps.games.findAll();
    const finished = showFinished
      ? games.filter((game) => !isRankableStatus(game.status)).sort((a, b) => a.title.localeCompare(b.title))
      : [];
    return { ranked: rankGames(games), finished };
  };
}

export { makeGetRanking };
export type { GetRankingInput, Ranking };
