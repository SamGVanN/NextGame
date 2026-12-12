/*
 * Changed games
 * The renumbering functions of rankOrder.service.ts return unchanged games as the very same
 * objects: comparing references tells which games must be saved.
 */

import type { Game } from '../../domain/entities/Game';
import { NotFoundError } from '../../domain/errors/NotFoundError';

/**
 * Games of the result that are new or changed
 * @param before The games given to the renumbering function
 * @param after What it returned
 */
function changedGames(before: readonly Game[], after: readonly Game[]): Game[] {
  const unchanged = new Set(before);
  return after.filter((game) => !unchanged.has(game));
}

/**
 * Finds a game by id in a collection
 * @throws {NotFoundError} If no game has this id
 */
function gameIn(games: readonly Game[], gameId: string): Game {
  const game = games.find((candidate) => candidate.id === gameId);
  if (game === undefined) throw new NotFoundError(`Game not found: ${gameId}`);
  return game;
}

export { changedGames, gameIn };
