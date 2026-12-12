/*
 * addGame
 * Creates a game at the end of its list: rank N+1 if its status is rankable, no rank otherwise.
 */

import type { z } from 'zod';
import { createGame, type Game } from '../../domain/entities/Game';
import { MIN_MANUAL_RANK } from '../../domain/constants';
import { appendGame } from '../../domain/services/rankOrder.service';
import { createManualRank } from '../../domain/value-objects/ManualRank';
import { isRankableStatus } from '../../domain/value-objects/PlayStatus';
import type { UseCaseDependencies } from '../dependencies';
import { addGameSchema } from '../dto/game.dto';
import { parseInput } from '../dto/parseInput';
import { changedGames, gameIn } from '../services/changedGames.service';
import { toGameParams } from '../services/gameParams.service';
import { assertUsableReferences } from '../services/references.service';

type AddGameInput = z.input<typeof addGameSchema>;

/**
 * Builds the addGame use case
 * @param deps Ports, clock and id generator
 */
function makeAddGame(deps: UseCaseDependencies) {
  /**
   * Adds a game
   * @param input The new game; its rank is chosen by the application
   * @returns The saved game
   * @throws {ValidationError} If the input breaks a rule, or uses an archived entry
   * @throws {NotFoundError} If the platform, source or a genre does not exist
   */
  return async function addGame(input: AddGameInput): Promise<Game> {
    const { owned, status, title, platformId, releaseState, ...fields } = parseInput(addGameSchema, input);
    await assertUsableReferences(deps, { ...fields, platformId }, null);
    const now = deps.now();
    const game = createGame({
      ...toGameParams(fields),
      id: deps.newId(),
      title,
      owned,
      platformId,
      status,
      releaseState,
      // A placeholder: appendGame() gives the real rank, at the end of the list
      manualRank: isRankableStatus(status) ? createManualRank(MIN_MANUAL_RANK) : null,
      createdAt: now,
      updatedAt: now,
    });
    const games = await deps.games.findAll();
    const result = appendGame(games, game, now);
    await deps.games.saveAll(changedGames(games, result));
    return gameIn(result, game.id);
  };
}

export { makeAddGame };
export type { AddGameInput };
