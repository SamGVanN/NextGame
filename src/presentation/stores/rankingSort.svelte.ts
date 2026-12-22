/*
 * Ranking sort
 * The column the ranking view is sorted by, for the session, like the filters. Sorting itself is
 * the sortRanking use case; the ranking and the podium never change.
 */

import type { UseCases } from '../../application/createUseCases';
import type { RankingSort, SortKey } from '../../application/dto/rankingSort.dto';
import type { FilteredRanking } from '../../application/services/filterGames.service';
import { RANKING_ORDER, firstDirection, isRankingOrder } from '../../application/services/sortRanking.service';

/**
 * Dependencies of the ranking sort store
 * @interface
 */
interface RankingSortDeps {
  useCases: Pick<UseCases, 'sortRanking' | 'countMissing'>;
}

/**
 * Builds the ranking sort store
 * @param deps The sortRanking and countMissing use cases
 */
function createRankingSortStore(deps: RankingSortDeps) {
  let sort = $state.raw<RankingSort>(RANKING_ORDER);

  return {
    /** The current column and direction */
    get current(): RankingSort {
      return sort;
    },
    /** True when the view is in ranking order */
    get isRankingOrder(): boolean {
      return isRankingOrder(sort);
    },
    /**
     * A click on a column: a new column starts in its natural direction, the same column turns
     * over. The position column always goes back to the ranking order.
     * @param key The column clicked
     */
    toggle(key: SortKey): void {
      if (key === RANKING_ORDER.key) sort = RANKING_ORDER;
      else if (key === sort.key) sort = { key, direction: sort.direction === 'asc' ? 'desc' : 'asc' };
      else sort = { key, direction: firstDirection(key) };
    },
    /** Back to the ranking order */
    reset(): void {
      sort = RANKING_ORDER;
    },
    /**
     * Sorts a filtered view by the current column
     * @param view The output of filterGames
     */
    apply(view: FilteredRanking): FilteredRanking {
      return deps.useCases.sortRanking(view, sort);
    },
    /**
     * The games of a view without the value of the current column
     * @param view The output of filterGames
     */
    missing(view: FilteredRanking): number {
      return deps.useCases.countMissing(view, sort.key);
    },
  };
}

type RankingSortStore = ReturnType<typeof createRankingSortStore>;

export { createRankingSortStore };
export type { RankingSortStore };
