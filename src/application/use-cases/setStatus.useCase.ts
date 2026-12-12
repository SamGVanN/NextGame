/*
 * setStatus
 * Changes the status of a game, which removes or gives back its rank.
 */

import type { z } from 'zod';
import type { Game } from '../../domain/entities/Game';
import { changeStatus } from '../../domain/services/rankOrder.service';
import type { UseCaseDependencies } from '../dependencies';
import { setStatusSchema } from '../dto/game.dto';
import { parseInput } from '../dto/parseInput';
import { changedGames, gameIn } from '../services/changedGames.service';

type SetStatusInput = z.input<typeof setStatusSchema>;

/**
 * Builds the setStatus use case
 * @param deps Ports and clock
 */
function makeSetStatus(deps: UseCaseDependencies) {
  /**
   * Changes the status of a game. Finished or abandoned: the game leaves the ranking and its list
   * is renumbered. Rankable again: it goes to the end of its list.
   * @param input The game id and its new status
   * @returns The saved game
   * @throws {NotFoundError} If the game does not exist
   */
  return async function setStatus(input: SetStatusInput): Promise<Game> {
    const { gameId, status } = parseInput(setStatusSchema, input);
    const games = await deps.games.findAll();
    const result = changeStatus(games, gameId, status, deps.now());
    await deps.games.saveAll(changedGames(games, result));
    return gameIn(result, gameId);
  };
}

export { makeSetStatus };
export type { SetStatusInput };
