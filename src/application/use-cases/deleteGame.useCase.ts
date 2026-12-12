/*
 * deleteGame
 * Deletes a game and renumbers its list.
 */

import type { z } from 'zod';
import { removeGame } from '../../domain/services/rankOrder.service';
import type { UseCaseDependencies } from '../dependencies';
import { gameIdSchema } from '../dto/game.dto';
import { parseInput } from '../dto/parseInput';
import { changedGames } from '../services/changedGames.service';

type DeleteGameInput = z.input<typeof gameIdSchema>;

/**
 * Builds the deleteGame use case
 * @param deps Ports and clock
 */
function makeDeleteGame(deps: UseCaseDependencies) {
  /**
   * Deletes a game
   * @param input The game id
   * @throws {NotFoundError} If the game does not exist
   */
  return async function deleteGame(input: DeleteGameInput): Promise<void> {
    const { gameId } = parseInput(gameIdSchema, input);
    const games = await deps.games.findAll();
    const result = removeGame(games, gameId, deps.now());
    // Two calls, not one transaction (PRD scope change): if the renumbering fails, its error
    // is raised and the gap left in the list is closed by the next renumbering.
    await deps.games.delete(gameId);
    await deps.games.saveAll(changedGames(games, result));
  };
}

export { makeDeleteGame };
export type { DeleteGameInput };
