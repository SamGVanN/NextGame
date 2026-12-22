/*
 * sortRanking
 * Sorts the filtered ranking view by a column, to look at the games another way (best Metascore
 * first, shortest first…). A display computation only, like filterGames: the ranking is not
 * recomputed, positions and filtered positions do not change, and the podium keeps the ranking
 * order (docs/REFERENCE/ranking-rules.md, "Tri d'affichage").
 */

import type { Game } from '../../domain/entities/Game';
import { parseInput } from '../dto/parseInput';
import { rankingSortSchema, type RankingSort, type SortDirection, type SortKey } from '../dto/rankingSort.dto';
import type { FilteredRanking, FilteredRankedGame } from './filterGames.service';

/** The ranking order: the view as filterGames gives it */
const RANKING_ORDER: RankingSort = { key: 'position', direction: 'asc' };

/** The columns whose value a game may not have yet: the view counts the games without it */
const OPTIONAL_KEYS: readonly SortKey[] = ['metascore', 'hltbMain', 'hltbMainExtra'];

/**
 * The direction of a first click on a column: the best Metascore first, everything else from
 * the smallest (shortest game, A to Z, owned before wish list, ranking order)
 * @param key The column
 */
function firstDirection(key: SortKey): SortDirection {
  return key === 'metascore' ? 'desc' : 'asc';
}

/**
 * Tells whether a sort is the ranking order
 * @param sort The sort of the view
 */
function isRankingOrder(sort: RankingSort): boolean {
  return sort.key === RANKING_ORDER.key && sort.direction === RANKING_ORDER.direction;
}

/**
 * Tells whether the games may lack the value of a column, so that the view counts them
 * @param key The column
 */
function isOptionalKey(key: SortKey): boolean {
  return OPTIONAL_KEYS.includes(key);
}

/**
 * The value of a column for a game, or null when the game does not have it. A finished game has
 * neither position nor manual rank.
 */
function valueOf(game: Game, position: number | null, key: SortKey): number | string | null {
  switch (key) {
    case 'position':
      return position;
    case 'title':
      return game.title;
    case 'list':
      return game.owned ? 0 : 1;
    case 'manualRank':
      return game.manualRank;
    case 'metascore':
      return game.metascore;
    case 'hltbMain':
      return game.hltbMain;
    case 'hltbMainExtra':
      return game.hltbMainExtra;
  }
}

/**
 * Sorts rows by the value of a column. A row without value comes last in both directions; equal
 * values keep the order received (the ranking order, or the title for finished games).
 */
function sortRows<Row>(rows: readonly Row[], value: (row: Row) => number | string | null, direction: SortDirection): Row[] {
  const sign = direction === 'asc' ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, value: value(row) }))
    .sort((a, b) => {
      if (a.value === null || b.value === null) {
        return Number(a.value === null) - Number(b.value === null) || a.index - b.index;
      }
      const order =
        typeof a.value === 'string' && typeof b.value === 'string'
          ? a.value.localeCompare(b.value)
          : Number(a.value) - Number(b.value);
      return sign * order || a.index - b.index;
    })
    .map((entry) => entry.row);
}

/**
 * Sorts both sections of the view by a column. Pure function: the view given is never modified.
 * @param view The output of filterGames
 * @param sort The column and the direction
 * @returns The same games with the same positions, in the order of the column
 * @throws {ValidationError} If the sort is malformed
 */
function sortRanking(view: FilteredRanking, sort: RankingSort): FilteredRanking {
  const { key, direction } = parseInput(rankingSortSchema, sort);
  if (isRankingOrder({ key, direction })) return { ranked: [...view.ranked], finished: [...view.finished] };
  return {
    ranked: sortRows<FilteredRankedGame>(view.ranked, (entry) => valueOf(entry.game, entry.position, key), direction),
    finished: sortRows<Game>(view.finished, (game) => valueOf(game, null, key), direction),
  };
}

/**
 * Counts the games of the view, both sections, without a value for an optional column
 * (Metascore, durations); 0 for the other columns, which every game shown has
 * @param view The output of filterGames
 * @param key The column
 */
function countMissing(view: FilteredRanking, key: SortKey): number {
  if (!isOptionalKey(key)) return 0;
  const games = [...view.ranked.map((entry) => entry.game), ...view.finished];
  return games.filter((game) => valueOf(game, null, key) === null).length;
}

export { RANKING_ORDER, countMissing, firstDirection, isRankingOrder, sortRanking };
