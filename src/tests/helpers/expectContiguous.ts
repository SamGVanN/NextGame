/*
 * Test helper: checks the rank invariant of domain-model.md on a collection of games
 * Not a spec file: shared by the domain and application tests.
 */

import { expect } from 'vitest';
import { isRankableGame, type Game } from '../../domain/entities/Game';

/**
 * Checks that the ranks of each list (owned, wish list) are 1..N with no gap or duplicate,
 * and that games which are not rankable have no rank
 * @param games Every game of both lists
 */
function expectContiguous(games: readonly Game[]): void {
  for (const owned of [true, false]) {
    const ranks = games
      .filter((candidate) => candidate.owned === owned && isRankableGame(candidate))
      .map((candidate) => candidate.manualRank)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(ranks).toEqual(ranks.map((_, index) => index + 1));
  }
  for (const candidate of games.filter((other) => !isRankableGame(other))) {
    expect(candidate.manualRank).toBeNull();
  }
}

export { expectContiguous };
