/*
 * Duplicate game
 * A game is kept once in the library (domain-model.md, « Unicité du titre »): two games are the
 * same when their titles are, ignoring case, accents and punctuation, whatever their list.
 */

import type { Game } from '../entities/Game';
import { DuplicateGameError } from '../errors/DuplicateGameError';
import { comparableTitle } from './candidateMatch.service';

/**
 * The game of the library that has this title
 * @param games Every game of the library, both lists
 * @param title The title of a new or renamed game
 * @param exceptId The game being renamed, which may keep its own title; null for a new game
 * @returns The other game with this title, or null if there is none
 */
function findSameTitle(games: readonly Game[], title: string, exceptId: string | null = null): Game | null {
  const wanted = comparableTitle(title);
  if (wanted === '') return null;
  return games.find((game) => game.id !== exceptId && comparableTitle(game.title) === wanted) ?? null;
}

/**
 * Checks that no other game of the library has this title
 * @param games Every game of the library, both lists
 * @param title The title of a new or renamed game
 * @param exceptId The game being renamed; null for a new game
 * @throws {DuplicateGameError} If another game has this title
 */
function assertTitleIsFree(games: readonly Game[], title: string, exceptId: string | null = null): void {
  const existing = findSameTitle(games, title, exceptId);
  if (existing !== null) throw new DuplicateGameError(existing.title);
}

export { assertTitleIsFree, findSameTitle };
