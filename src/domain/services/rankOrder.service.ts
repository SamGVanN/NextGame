/*
 * Rank Order Service
 * Keeps the manual ranks of each list (owned, wish list) contiguous: 1, 2, 3... with no gap.
 * It does not compute the ranking itself: that is ranking.service.ts.
 *
 * Every function is pure: it takes all the games of both lists and returns a new array where
 * the games whose rank or fields changed are new objects with `updatedAt = now`. Use cases
 * save the result. Ranks are rebuilt from the existing order (rank, then title, then id), so
 * inconsistent ranks read from storage come back to 1..N on the next operation.
 */

import { isRankableGame, type Game, type RankableGame } from '../entities/Game';
import { createManualRank, type ManualRank } from '../value-objects/ManualRank';
import { isRankableStatus, type PlayStatus } from '../value-objects/PlayStatus';
import { NotFoundError } from '../errors/NotFoundError';
import { ValidationError } from '../errors/ValidationError';
import { isUuidV4 } from '../validation/formats';

/**
 * Finds a game by id
 * @throws {NotFoundError} If no game has this id
 */
function findGame(games: readonly Game[], gameId: string): Game {
  const game = games.find((candidate) => candidate.id === gameId);
  if (game === undefined) throw new NotFoundError(`Game not found: ${gameId}`);
  return game;
}

/**
 * Ids of the rankable games of one list, in their current order
 * @param games All games
 * @param owned The list: owned games or wish list
 */
function orderedIds(games: readonly Game[], owned: boolean): string[] {
  return games
    .filter((game): game is RankableGame => game.owned === owned && isRankableGame(game))
    .sort(
      (a, b) => a.manualRank - b.manualRank || a.title.localeCompare(b.title) || a.id.localeCompare(b.id)
    )
    .map((game) => game.id);
}

/**
 * Gives each listed game the rank of its position in the list (1-based)
 * @param games All games
 * @param ids Ids of one list, in the wanted order
 * @param now Date written in `updatedAt` of every game whose rank changes
 */
function withRanks(games: readonly Game[], ids: readonly string[], now: Date): Game[] {
  const ranks = new Map(ids.map((id, index) => [id, index + 1]));
  return games.map((game) => {
    const newRank = ranks.get(game.id);
    if (newRank === undefined || newRank === game.manualRank) return game;
    return { ...game, manualRank: createManualRank(newRank), updatedAt: now };
  });
}

/**
 * Replaces one game by a new version of it
 */
function replaceGame(games: readonly Game[], updated: Game): Game[] {
  return games.map((game) => (game.id === updated.id ? updated : game));
}

/**
 * Adds a new game, whatever rank it was created with. A rankable game goes to the top of the wish
 * list (a game just noticed is a game one wants), or to the end of the owned games.
 * @param games All existing games
 * @param game The new game
 * @param now Modification date
 * @throws {ValidationError} If a game with the same id already exists
 */
function insertGame(games: readonly Game[], game: Game, now: Date): Game[] {
  if (games.some((existing) => existing.id === game.id)) {
    throw new ValidationError(`A game with id ${game.id} already exists`);
  }
  const ids = orderedIds(games, game.owned);
  if (isRankableGame(game)) {
    if (game.owned) ids.push(game.id);
    else ids.unshift(game.id);
  }
  return withRanks([...games, game], ids, now);
}

/**
 * Removes a game and closes the gap it leaves in its list
 * @param games All games
 * @param gameId The game to remove
 * @param now Modification date
 * @throws {NotFoundError} If the game does not exist
 */
function removeGame(games: readonly Game[], gameId: string, now: Date): Game[] {
  const target = findGame(games, gameId);
  const rest = games.filter((game) => game.id !== gameId);
  return withRanks(rest, orderedIds(rest, target.owned), now);
}

/**
 * Moves a ranked game to a new rank in its list (drag and drop); the games in between shift by one
 * @param games All games
 * @param gameId The game to move
 * @param newRank Its new rank, between 1 and the size of its list
 * @param now Modification date
 * @throws {NotFoundError} If the game does not exist
 * @throws {ValidationError} If the game is not ranked or the rank is outside its list
 */
function moveGame(games: readonly Game[], gameId: string, newRank: ManualRank, now: Date): Game[] {
  const target = findGame(games, gameId);
  if (!isRankableGame(target)) throw new ValidationError(`A ${target.status} game has no rank to change`);
  const rank = createManualRank(newRank);
  const ids = orderedIds(games, target.owned).filter((id) => id !== gameId);
  if (rank > ids.length + 1) {
    throw new ValidationError(`Rank ${rank} is outside the list, which has ${ids.length + 1} ranked games`);
  }
  ids.splice(rank - 1, 0, gameId);
  return withRanks(games, ids, now);
}

/**
 * Changes the status of a game. Becoming finished or abandoned removes its rank; becoming
 * rankable again puts it at the end of its list.
 * @param games All games
 * @param gameId The game to change
 * @param status The new status
 * @param now Modification date
 * @throws {NotFoundError} If the game does not exist
 */
function changeStatus(games: readonly Game[], gameId: string, status: PlayStatus, now: Date): Game[] {
  const target = findGame(games, gameId);
  if (target.status === status) return [...games];
  const wasRankable = isRankableGame(target);
  const willBeRankable = isRankableStatus(status);
  const ids = orderedIds(games, target.owned).filter((id) => willBeRankable || id !== gameId);
  if (willBeRankable && !wasRankable) ids.push(gameId);
  const updated: Game = {
    ...target,
    status,
    // A game that becomes rankable gets its rank from withRanks() just below
    manualRank: willBeRankable ? target.manualRank : null,
    updatedAt: now,
  };
  return withRanks(replaceGame(games, updated), ids, now);
}

/**
 * Moves a game to the other list. A ranked game goes to the top of the owned games (a game just
 * bought is one to play soon) or to the end of the wish list. A game that is no longer owned
 * loses its source; a game that becomes owned may get one at the same time (« Got it »).
 * @param games All games
 * @param gameId The game to change
 * @param owned true to move it to the owned games, false to the wish list
 * @param now Modification date
 * @param sourceId The source of a game that becomes owned; null keeps the game without source
 * @throws {NotFoundError} If the game does not exist
 * @throws {ValidationError} If a source is given for a game that does not become owned, or is
 *   not a UUID v4
 */
function changeOwned(
  games: readonly Game[],
  gameId: string,
  owned: boolean,
  now: Date,
  sourceId: string | null = null
): Game[] {
  const target = findGame(games, gameId);
  if (sourceId !== null) {
    if (!owned || target.owned) throw new ValidationError('A source is only given to a game that becomes owned');
    if (!isUuidV4(sourceId)) throw new ValidationError(`Invalid source id: ${sourceId}`);
  }
  if (target.owned === owned) return [...games];
  const leftIds = orderedIds(games, target.owned).filter((id) => id !== gameId);
  const joinedIds = orderedIds(games, owned);
  if (isRankableGame(target)) {
    if (owned) joinedIds.unshift(gameId);
    else joinedIds.push(gameId);
  }
  const updated: Game = { ...target, owned, sourceId: owned ? sourceId : null, updatedAt: now };
  return withRanks(withRanks(replaceGame(games, updated), leftIds, now), joinedIds, now);
}

export { changeOwned, changeStatus, insertGame, moveGame, removeGame };
