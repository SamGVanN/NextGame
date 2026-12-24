/*
 * Filters
 * The criteria of the ranking view. Filtering itself is the filterGames use case.
 */

import type { UseCases } from '../../application/createUseCases';
import type { GameFilter } from '../../application/dto/gameFilter.dto';
import type { FilteredRanking } from '../../application/services/filterGames.service';
import type { Ranking } from '../../application/use-cases/getRanking.useCase';

/**
 * Dependencies of the filters store
 * @interface
 */
interface FiltersDeps {
  useCases: Pick<UseCases, 'filterGames'>;
}

/**
 * Tells whether a criterion keeps only some games: an empty list, an empty text or an unticked
 * box does not
 */
function isSet(value: GameFilter[keyof GameFilter]): boolean {
  if (value === undefined || value === null || value === false) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim() !== '';
  return true;
}

/**
 * Builds the filters store
 * @param deps The filterGames use case
 */
function createFiltersStore(deps: FiltersDeps) {
  let criteria = $state.raw<GameFilter>({});

  return {
    /** The current criteria */
    get criteria(): GameFilter {
      return criteria;
    },
    /** True if at least one criterion is set: the view then shows the filtered positions */
    get isActive(): boolean {
      return Object.values(criteria).some(isSet);
    },
    /**
     * Changes some criteria and keeps the others
     * @param patch The criteria to change
     */
    set(patch: GameFilter): void {
      criteria = { ...criteria, ...patch };
    },
    /** Removes every criterion */
    reset(): void {
      criteria = {};
    },
    /**
     * Applies the criteria to a ranking
     * @param ranking The output of getRanking
     * @throws {ValidationError} If a criterion is malformed
     */
    apply(ranking: Ranking): FilteredRanking {
      return deps.useCases.filterGames(ranking, criteria);
    },
  };
}

type FiltersStore = ReturnType<typeof createFiltersStore>;

export { createFiltersStore };
export type { FiltersStore };
