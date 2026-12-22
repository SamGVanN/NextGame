/*
 * filterGames
 * Filters the ranking view and gives each ranked game its position in the filtered view
 * (the "real-time ranking" column of the Excel workbook). A display computation only: the
 * ranking itself is not recomputed and global positions do not change.
 * Also the search in the titles of the Lists page, with the same comparison.
 */

import type { z } from 'zod';
import type { Game } from '../../domain/entities/Game';
import type { RankedGame } from '../../domain/types/RankedGame';
import { gameFilterSchema, type GameFilter } from '../dto/gameFilter.dto';
import { parseInput } from '../dto/parseInput';
import type { Ranking } from '../use-cases/getRanking.useCase';
import type { GameList, GameLists } from '../use-cases/listGames.useCase';

/** A ranked game with its position among the games kept by the filter */
interface FilteredRankedGame extends RankedGame {
  filteredPosition: number; // 1-based
}

/**
 * The filtered ranking view
 * @interface
 */
interface FilteredRanking {
  ranked: FilteredRankedGame[];
  /** Finished and abandoned games kept by the filter; they have no position */
  finished: Game[];
}

type Criteria = z.output<typeof gameFilterSchema>;

/**
 * Lower case without accents, for the title search
 */
function normalized(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr');
}

/**
 * Tells whether a value is one of the wanted ones; no wanted value means no filter
 */
function isOneOf<T>(wanted: readonly T[] | undefined, value: T): boolean {
  return wanted === undefined || wanted.length === 0 || wanted.includes(value);
}

/**
 * Tells whether at least one value is wanted; no wanted value means no filter
 */
function hasOneOf<T>(wanted: readonly T[] | undefined, values: readonly T[]): boolean {
  return wanted === undefined || wanted.length === 0 || values.some((value) => wanted.includes(value));
}

/**
 * Tells whether a Metascore is within the bounds. A game without Metascore is left out as soon
 * as a bound is set: nothing says it would be within them.
 */
function isWithin(metascore: number | null, min: number | null | undefined, max: number | null | undefined): boolean {
  const lower = min ?? null;
  const upper = max ?? null;
  if (lower === null && upper === null) return true;
  if (metascore === null) return false;
  return (lower === null || metascore >= lower) && (upper === null || metascore <= upper);
}

/**
 * Tells whether a game meets every criterion
 */
function matches(game: Game, criteria: Criteria): boolean {
  return (
    isOneOf(criteria.sourceIds, game.sourceId) &&
    isOneOf(criteria.statuses, game.status) &&
    isOneOf(criteria.releaseStates, game.releaseState) &&
    isOneOf(criteria.platformIds, game.platformId) &&
    isWithin(game.metascore, criteria.metascoreMin, criteria.metascoreMax) &&
    hasOneOf(criteria.gameModes, game.gameModes) &&
    hasOneOf(criteria.genreIds, game.genreIds) &&
    titleContains(game.title, criteria.title ?? '')
  );
}

/**
 * Tells whether a title contains the search, case and accents ignored; an empty search keeps all
 */
function titleContains(title: string, search: string): boolean {
  const wanted = normalized(search).trim();
  return wanted === '' || normalized(title).includes(wanted);
}

/**
 * Keeps, in both lists of the Lists page, the games whose title contains the search. Each list
 * keeps its order; the ranks are not changed. Pure function.
 * @param lists The output of listGames
 * @param search Part of a title, case and accents ignored; empty keeps every game
 * @returns The games kept, in the same lists
 */
function searchGameLists(lists: GameLists, search: string): GameLists {
  const keep = (list: GameList): GameList => ({
    ranked: list.ranked.filter((game) => titleContains(game.title, search)),
    unranked: list.unranked.filter((game) => titleContains(game.title, search)),
  });
  return { owned: keep(lists.owned), wishlist: keep(lists.wishlist) };
}

/**
 * Filters the ranking view. Pure function: the ranking given is never modified.
 * @param ranking The output of getRanking
 * @param filter The criteria; values of one criterion are alternatives, criteria combine
 * @returns The games kept, ranked ones with their position in the filtered view
 * @throws {ValidationError} If the filter is malformed
 */
function filterGames(ranking: Ranking, filter: GameFilter): FilteredRanking {
  const criteria = parseInput(gameFilterSchema, filter);
  return {
    ranked: ranking.ranked
      .filter((entry) => matches(entry.game, criteria))
      .map((entry, index) => ({ ...entry, filteredPosition: index + 1 })),
    finished: ranking.finished.filter((game) => matches(game, criteria)),
  };
}

export { filterGames, searchGameLists };
export type { FilteredRankedGame, FilteredRanking };
