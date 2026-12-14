/*
 * Snapshot Service
 * Checks the rules that span several objects of a snapshot, before it replaces the library.
 * Each object has already been checked by its factory: only cross-object rules remain here.
 */

import { isRankableGame, type Game, type RankableGame } from '../entities/Game';
import { assertUniqueLabel, type ReferenceItem } from '../entities/ReferenceItem';
import { ValidationError } from '../errors/ValidationError';
import type { DataSnapshot } from '../types/DataSnapshot';

/** The lists of a snapshot, by name */
type ListName = 'platforms' | 'sources' | 'genres';

/**
 * Checks that no id appears twice in a collection
 * @param name Collection name, for the message
 * @throws {ValidationError} On the first duplicate id
 */
function assertUniqueIds(name: string, objects: readonly { id: string }[]): void {
  const seen = new Set<string>();
  for (const { id } of objects) {
    if (seen.has(id)) throw new ValidationError(`${name}: id ${id} appears twice`);
    seen.add(id);
  }
}

/**
 * Checks that no label appears twice in a list (case ignored, like when adding an entry)
 * @throws {ValidationError} On the first duplicate label
 */
function assertUniqueLabels(name: ListName, items: readonly ReferenceItem[]): void {
  items.forEach((item, index) => {
    try {
      assertUniqueLabel(items.slice(0, index), item.label);
    } catch (error) {
      // assertUniqueLabel only throws ValidationError; the list name is added for the message
      throw new ValidationError(`${name}: ${(error as ValidationError).message}`);
    }
  });
}

/**
 * Checks that every list entry a game uses is in the snapshot
 * @throws {ValidationError} Naming the game and the missing entry
 */
function assertReferences(game: Game, ids: Record<ListName, Set<string>>): void {
  const used: [ListName, string][] = [
    ...(game.platformId === null ? [] : [['platforms', game.platformId] as [ListName, string]]),
    ...(game.sourceId === null ? [] : [['sources', game.sourceId] as [ListName, string]]),
    ...game.genreIds.map((genreId): [ListName, string] => ['genres', genreId]),
  ];
  for (const [list, id] of used) {
    if (!ids[list].has(id)) {
      throw new ValidationError(`Game "${game.title}" (${game.id}) uses ${id}, which is not in ${list}`);
    }
  }
}

/**
 * Checks that the ranks of one list are 1..N, without gap or duplicate
 * @throws {ValidationError} Naming the list and the expected ranks
 */
function assertContiguousRanks(games: readonly Game[], owned: boolean): void {
  const ranks = games
    .filter((game): game is RankableGame => game.owned === owned && isRankableGame(game))
    .map((game) => game.manualRank)
    .sort((a, b) => a - b);
  const listName = owned ? 'owned games' : 'wish list';
  ranks.forEach((rank, index) => {
    if (rank !== index + 1) {
      throw new ValidationError(
        `Ranks of the ${listName} must be 1 to ${ranks.length} without gap or duplicate, got ${ranks.join(', ')}`
      );
    }
  });
}

/**
 * Checks the cross-object rules of a snapshot: unique ids and labels, every list entry used by
 * a game present, ranks of both lists contiguous. Nothing is repaired.
 * @param snapshot A snapshot whose objects were built by the domain factories
 * @throws {ValidationError} On the first rule broken, naming the object at fault
 */
function assertConsistentSnapshot(snapshot: DataSnapshot): void {
  const lists: ListName[] = ['platforms', 'sources', 'genres'];
  for (const name of lists) {
    assertUniqueIds(name, snapshot[name]);
    assertUniqueLabels(name, snapshot[name]);
  }
  assertUniqueIds('games', snapshot.games);

  const ids = {
    platforms: new Set(snapshot.platforms.map((item) => item.id)),
    sources: new Set(snapshot.sources.map((item) => item.id)),
    genres: new Set(snapshot.genres.map((item) => item.id)),
  };
  for (const game of snapshot.games) assertReferences(game, ids);
  assertContiguousRanks(snapshot.games, true);
  assertContiguousRanks(snapshot.games, false);
}

export { assertConsistentSnapshot };
