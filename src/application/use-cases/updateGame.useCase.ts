/*
 * updateGame
 * Changes descriptive fields of a game. Possession, status and rank have their own use cases.
 */

import type { z } from 'zod';
import { createGame, type Game } from '../../domain/entities/Game';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import { assertTitleIsFree } from '../../domain/services/duplicateGame.service';
import type { UseCaseDependencies } from '../dependencies';
import { updateGameSchema } from '../dto/game.dto';
import { parseInput } from '../dto/parseInput';
import { toGameParams } from '../services/gameParams.service';
import { assertUsableReferences } from '../services/references.service';

type UpdateGameInput = z.input<typeof updateGameSchema>;

/**
 * Builds the updateGame use case
 * @param deps Ports and clock
 */
function makeUpdateGame(deps: UseCaseDependencies) {
  /**
   * Updates a game: only the given fields change
   * @param input The game id and the fields to change
   * @returns The saved game
   * @throws {NotFoundError} If the game, or a platform, source or genre given, does not exist
   * @throws {DuplicateGameError} If the new title is the one of another game of the library
   * @throws {ValidationError} If the result breaks a rule (a source on a game that is not owned...),
   *   or uses an archived entry the game did not use yet
   */
  return async function updateGame(input: UpdateGameInput): Promise<Game> {
    const { gameId, changes } = parseInput(updateGameSchema, input);
    const current = await deps.games.findById(gameId);
    if (current === null) throw new NotFoundError(`Game not found: ${gameId}`);
    if (changes.title !== undefined) assertTitleIsFree(await deps.games.findAll(), changes.title, gameId);
    await assertUsableReferences(deps, changes, current);
    // Rebuilt through createGame() so that every rule is checked again on the result
    const updated = createGame({ ...current, ...toGameParams(changes), updatedAt: deps.now() });
    await deps.games.save(updated);
    return updated;
  };
}

export { makeUpdateGame };
export type { UpdateGameInput };
