/*
 * Duplicate game
 * A game is kept once in the library (domain-model.md, « Unicité d'un jeu »): two games are the
 * same when their titles are, ignoring case, accents and punctuation, or when they have the same
 * RAWG id or the same IGDB id, whatever their list.
 */

import type { Game } from '../entities/Game';
import { DuplicateGameError, type SameGameField } from '../errors/DuplicateGameError';
import { comparableTitle } from './candidateMatch.service';

/**
 * What tells a game apart. A field left out is not compared: a renamed game is checked on its
 * new title only. A null id is no id: it matches nothing.
 * @interface
 */
interface GameIdentity {
  title?: string | undefined;
  rawgId?: number | null | undefined;
  igdbId?: number | null | undefined;
}

/**
 * The other game of the library and the field they share
 * @interface
 */
interface SameGame {
  game: Game;
  by: SameGameField;
}

/**
 * The game of the library that is the same as this one
 * @param games Every game of the library, both lists
 * @param identity The title and ids of a new or changed game; only the fields given are compared
 * @param exceptId The game being changed, which may keep its own title and ids; null for a new game
 * @returns The first other game found, by title, then RAWG id, then IGDB id; null if there is none
 */
function findSameGame(games: readonly Game[], identity: GameIdentity, exceptId: string | null = null): SameGame | null {
  const others = games.filter((game) => game.id !== exceptId);
  const title = identity.title === undefined ? '' : comparableTitle(identity.title);
  const byTitle = title === '' ? undefined : others.find((game) => comparableTitle(game.title) === title);
  if (byTitle !== undefined) return { game: byTitle, by: 'title' };
  for (const by of ['rawgId', 'igdbId'] as const) {
    const id = identity[by];
    const byId = id == null ? undefined : others.find((game) => game[by] === id);
    if (byId !== undefined) return { game: byId, by };
  }
  return null;
}

/**
 * Checks that no other game of the library has this title, RAWG id or IGDB id
 * @param games Every game of the library, both lists
 * @param identity The title and ids of a new or changed game; only the fields given are checked
 * @param exceptId The game being changed; null for a new game
 * @throws {DuplicateGameError} If another game has one of them
 */
function assertNotInLibrary(games: readonly Game[], identity: GameIdentity, exceptId: string | null = null): void {
  const same = findSameGame(games, identity, exceptId);
  if (same !== null) throw new DuplicateGameError(same.game.title, same.by);
}

export { assertNotInLibrary, findSameGame };
export type { GameIdentity, SameGame };
