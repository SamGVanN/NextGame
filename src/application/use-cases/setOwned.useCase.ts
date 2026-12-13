/*
 * setOwned
 * Moves a game between the owned games and the wish list.
 */

import type { z } from 'zod';
import type { Game } from '../../domain/entities/Game';
import { changeOwned } from '../../domain/services/rankOrder.service';
import type { UseCaseDependencies } from '../dependencies';
import { setOwnedSchema } from '../dto/game.dto';
import { parseInput } from '../dto/parseInput';
import { changedGames, gameIn } from '../services/changedGames.service';

type SetOwnedInput = z.input<typeof setOwnedSchema>;

/**
 * Builds the setOwned use case
 * @param deps Ports and clock
 */
function makeSetOwned(deps: UseCaseDependencies) {
  /**
   * Changes the possession of a game: a ranked game goes to the top of the owned games or to the
   * end of the wish list, both lists are renumbered, and a game that is no longer owned loses
   * its source
   * @param input The game id and its new possession
   * @returns The saved game
   * @throws {NotFoundError} If the game does not exist
   */
  return async function setOwned(input: SetOwnedInput): Promise<Game> {
    const { gameId, owned } = parseInput(setOwnedSchema, input);
    const games = await deps.games.findAll();
    const result = changeOwned(games, gameId, owned, deps.now());
    await deps.games.saveAll(changedGames(games, result));
    return gameIn(result, gameId);
  };
}

export { makeSetOwned };
export type { SetOwnedInput };
