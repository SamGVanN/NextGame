/*
 * moveGame
 * Moves a ranked game to a new rank in its list (drag and drop).
 */

import type { z } from 'zod';
import { moveGame as moveInList } from '../../domain/services/rankOrder.service';
import { createManualRank } from '../../domain/value-objects/ManualRank';
import type { UseCaseDependencies } from '../dependencies';
import { moveGameSchema } from '../dto/game.dto';
import { parseInput } from '../dto/parseInput';
import { changedGames } from '../services/changedGames.service';

type MoveGameInput = z.input<typeof moveGameSchema>;

/**
 * Builds the moveGame use case
 * @param deps Ports and clock
 */
function makeMoveGame(deps: UseCaseDependencies) {
  /**
   * Moves a game; the games in between shift by one
   * @param input The game id and its new rank, between 1 and the size of its list
   * @throws {NotFoundError} If the game does not exist
   * @throws {ValidationError} If the game is not ranked or the rank is outside its list
   */
  return async function moveGame(input: MoveGameInput): Promise<void> {
    const { gameId, newRank } = parseInput(moveGameSchema, input);
    const rank = createManualRank(newRank);
    const games = await deps.games.findAll();
    const result = moveInList(games, gameId, rank, deps.now());
    await deps.games.saveAll(changedGames(games, result));
  };
}

export { makeMoveGame };
export type { MoveGameInput };
