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
import { assertUsableReferences } from '../services/references.service';

type SetOwnedInput = z.input<typeof setOwnedSchema>;

/**
 * Builds the setOwned use case
 * @param deps Ports and clock
 */
function makeSetOwned(deps: UseCaseDependencies) {
  /**
   * Changes the possession of a game: a ranked game goes to the top of the owned games or to the
   * end of the wish list, both lists are renumbered, and a game that is no longer owned loses
   * its source. A game that becomes owned may get its source in the same save (« Got it »).
   * @param input The game id, its new possession, and the source of a game that becomes owned
   * @returns The saved game
   * @throws {NotFoundError} If the game or the source does not exist
   * @throws {ValidationError} If the source is archived, or given to a game that does not
   *   become owned
   */
  return async function setOwned(input: SetOwnedInput): Promise<Game> {
    const { gameId, owned, sourceId = null } = parseInput(setOwnedSchema, input);
    const games = await deps.games.findAll();
    // The game is not owned yet, so it used no source: an archived one is refused
    await assertUsableReferences(deps, { sourceId }, null);
    const result = changeOwned(games, gameId, owned, deps.now(), sourceId);
    await deps.games.saveAll(changedGames(games, result));
    return gameIn(result, gameId);
  };
}

export { makeSetOwned };
export type { SetOwnedInput };
