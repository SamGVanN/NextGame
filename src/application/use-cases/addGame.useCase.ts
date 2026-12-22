/*
 * addGame
 * Creates a game: at the top of the wish list, or at the end of the owned games, if its status is
 * rankable; without rank otherwise.
 * A game already in the library (same title, RAWG id or IGDB id) is refused.
 */

import type { z } from 'zod';
import { createGame, type Game } from '../../domain/entities/Game';
import { MIN_MANUAL_RANK } from '../../domain/constants';
import { assertNotInLibrary } from '../../domain/services/duplicateGame.service';
import { insertGame } from '../../domain/services/rankOrder.service';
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
   * @throws {DuplicateGameError} If a game of the library already has this title, RAWG id or IGDB id
   * @throws {ValidationError} If the input breaks a rule, or uses an archived entry
   * @throws {NotFoundError} If the platform, source or a genre does not exist
   */
  return async function addGame(input: AddGameInput): Promise<Game> {
    const { owned, status, title, platformId, releaseState, ...fields } = parseInput(addGameSchema, input);
    const games = await deps.games.findAll();
    assertNotInLibrary(games, { title, rawgId: fields.rawgId, igdbId: fields.igdbId });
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
      // A placeholder: insertGame() gives the real rank, by the list the game joins
      manualRank: isRankableStatus(status) ? createManualRank(MIN_MANUAL_RANK) : null,
      createdAt: now,
      updatedAt: now,
    });
    const result = insertGame(games, game, now);
    await deps.games.saveAll(changedGames(games, result));
    return gameIn(result, game.id);
  };
}

export { makeAddGame };
export type { AddGameInput };
