/*
 * sortRanking tests: each column in both directions, games without value last, ties in ranking
 * order, positions untouched, finished games sorted too, and the count of missing values
 */

import { describe, it, expect } from 'vitest';
import type { RankingSort, SortKey } from '../../../application/dto/rankingSort.dto';
import { filterGames, type FilteredRanking } from '../../../application/services/filterGames.service';
import {
  RANKING_ORDER,
  countMissing,
  firstDirection,
  isRankingOrder,
  sortRanking,
} from '../../../application/services/sortRanking.service';
import type { Game } from '../../../domain/entities/Game';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { rankGames } from '../../../domain/services/ranking.service';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { createMinutes } from '../../../domain/value-objects/Minutes';
import { rank } from '../../domain/gameFactory';
import { storedGame } from '../testDependencies';

const score = createMetascore;
const hours = (value: number) => createMinutes(value * 60);

/**
 * Ranking: Hades 1, Celeste 2, Silksong 3 (wish list), Diablo 4, Bastion 5 (wish list).
 * Celeste and Diablo share a Metascore; Silksong has neither Metascore nor durations.
 * Finished: Portal (80), Braid (no Metascore), Outer Wilds (95), by title.
 */
function games(): Game[] {
  return [
    storedGame(1, { title: 'Hades', manualRank: rank(1), metascore: score(93), hltbMain: hours(22), hltbMainExtra: hours(49) }),
    storedGame(2, { title: 'Celeste', manualRank: rank(2), metascore: score(88), hltbMain: hours(8), hltbMainExtra: hours(19) }),
    storedGame(3, { title: 'Silksong', owned: false, manualRank: rank(1) }),
    storedGame(4, { title: 'Diablo', manualRank: rank(3), metascore: score(88), hltbMain: hours(24), hltbMainExtra: null }),
    storedGame(5, { title: 'Bastion', owned: false, manualRank: rank(2), metascore: score(86), hltbMain: hours(6), hltbMainExtra: hours(9) }),
    storedGame(6, { title: 'Portal', status: 'finished', manualRank: null, metascore: score(80), hltbMain: hours(3) }),
    storedGame(7, { title: 'Braid', status: 'abandoned', manualRank: null }),
    storedGame(8, { title: 'Outer Wilds', status: 'finished', manualRank: null, metascore: score(95), hltbMain: hours(17) }),
  ];
}

/** The view of games(), without filter, finished games shown by title */
function view(): FilteredRanking {
  const all = games();
  const finished = all.filter((game) => game.manualRank === null).sort((a, b) => a.title.localeCompare(b.title));
  return filterGames({ ranked: rankGames(all), finished }, {});
}

/** The titles of both sections once sorted */
function titles(sort: RankingSort, input: FilteredRanking = view()) {
  const result = sortRanking(input, sort);
  return { ranked: result.ranked.map((entry) => entry.game.title), finished: result.finished.map((game) => game.title) };
}

describe('sortRanking', () => {
  it('keeps the ranking order by default', () => {
    expect(titles(RANKING_ORDER)).toEqual({
      ranked: ['Hades', 'Celeste', 'Silksong', 'Diablo', 'Bastion'],
      finished: ['Braid', 'Outer Wilds', 'Portal'],
    });
  });

  it('sorts by Metascore, best first: a tie keeps the ranking order, no Metascore comes last', () => {
    expect(titles({ key: 'metascore', direction: 'desc' })).toEqual({
      ranked: ['Hades', 'Celeste', 'Diablo', 'Bastion', 'Silksong'],
      finished: ['Outer Wilds', 'Portal', 'Braid'],
    });
  });

  it('sorts by Metascore, lowest first: no Metascore still comes last', () => {
    expect(titles({ key: 'metascore', direction: 'asc' })).toEqual({
      ranked: ['Bastion', 'Celeste', 'Diablo', 'Hades', 'Silksong'],
      finished: ['Portal', 'Outer Wilds', 'Braid'],
    });
  });

  it.each<[SortKey, string[]]>([
    ['hltbMain', ['Bastion', 'Celeste', 'Hades', 'Diablo', 'Silksong']],
    ['hltbMainExtra', ['Bastion', 'Celeste', 'Hades', 'Silksong', 'Diablo']],
    ['title', ['Bastion', 'Celeste', 'Diablo', 'Hades', 'Silksong']],
    ['list', ['Hades', 'Celeste', 'Diablo', 'Silksong', 'Bastion']],
    ['manualRank', ['Hades', 'Silksong', 'Celeste', 'Bastion', 'Diablo']],
  ])('sorts by %s, smallest first', (key, ranked) => {
    expect(titles({ key, direction: 'asc' }).ranked).toEqual(ranked);
  });

  it.each<[SortKey, string[]]>([
    ['hltbMain', ['Diablo', 'Hades', 'Celeste', 'Bastion', 'Silksong']],
    ['title', ['Silksong', 'Hades', 'Diablo', 'Celeste', 'Bastion']],
    ['list', ['Silksong', 'Bastion', 'Hades', 'Celeste', 'Diablo']],
    ['position', ['Bastion', 'Diablo', 'Silksong', 'Celeste', 'Hades']],
  ])('sorts by %s, largest first', (key, ranked) => {
    expect(titles({ key, direction: 'desc' }).ranked).toEqual(ranked);
  });

  it('keeps the title order of finished games for the columns they have no value in', () => {
    expect(titles({ key: 'manualRank', direction: 'desc' }).finished).toEqual(['Braid', 'Outer Wilds', 'Portal']);
    expect(titles({ key: 'position', direction: 'desc' }).finished).toEqual(['Braid', 'Outer Wilds', 'Portal']);
  });

  it('never changes the positions, nor the positions in the filtered view', () => {
    const filtered = filterGames({ ranked: rankGames(games()), finished: [] }, { title: 'a' });
    const sorted = sortRanking(filtered, { key: 'metascore', direction: 'desc' });
    expect(sorted.ranked.map((entry) => [entry.game.title, entry.position, entry.filteredPosition])).toEqual([
      ['Hades', 1, 1],
      ['Diablo', 4, 2],
      ['Bastion', 5, 3],
    ]);
  });

  it('does not modify the view it receives', () => {
    const input = view();
    const before = structuredClone(input);
    sortRanking(input, { key: 'title', direction: 'desc' });
    const unchanged = sortRanking(input, RANKING_ORDER);
    expect(input).toEqual(before);
    expect(unchanged.ranked).not.toBe(input.ranked);
    expect(unchanged.finished).not.toBe(input.finished);
  });

  it('refuses an unknown column or direction', () => {
    expect(() => sortRanking(view(), { key: 'rating', direction: 'asc' } as unknown as RankingSort)).toThrow(ValidationError);
    expect(() => sortRanking(view(), { key: 'title', direction: 'up' } as unknown as RankingSort)).toThrow(ValidationError);
  });
});

describe('countMissing', () => {
  it('counts the games of both sections without the value of an optional column', () => {
    expect(countMissing(view(), 'metascore')).toBe(2);
    expect(countMissing(view(), 'hltbMain')).toBe(2);
    expect(countMissing(view(), 'hltbMainExtra')).toBe(5);
  });

  it('counts nothing for the columns every game shown has', () => {
    for (const key of ['position', 'title', 'list', 'manualRank'] as const) expect(countMissing(view(), key)).toBe(0);
  });
});

describe('sort helpers', () => {
  it('starts the Metascore with the best, every other column with the smallest', () => {
    expect(firstDirection('metascore')).toBe('desc');
    for (const key of ['position', 'title', 'list', 'manualRank', 'hltbMain', 'hltbMainExtra'] as const) {
      expect(firstDirection(key)).toBe('asc');
    }
  });

  it('knows the ranking order', () => {
    expect(isRankingOrder({ key: 'position', direction: 'asc' })).toBe(true);
    expect(isRankingOrder({ key: 'position', direction: 'desc' })).toBe(false);
    expect(isRankingOrder({ key: 'metascore', direction: 'asc' })).toBe(false);
  });
});
