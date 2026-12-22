/*
 * Ranking sort DTO
 * The column the ranking view is sorted by, and the direction. A display sort only: the ranking
 * and its positions never change (docs/REFERENCE/ranking-rules.md, "Tri d'affichage").
 */

import { z } from 'zod';

/** The sortable columns of the ranking table; position is the rank, the ranking order */
const SORT_KEYS = ['position', 'title', 'owned', 'metascore', 'hltbMain', 'hltbMainExtra'] as const;
const SORT_DIRECTIONS = ['asc', 'desc'] as const;

const rankingSortSchema = z.strictObject({
  key: z.enum(SORT_KEYS),
  direction: z.enum(SORT_DIRECTIONS),
});

type RankingSort = z.output<typeof rankingSortSchema>;
type SortKey = RankingSort['key'];
type SortDirection = RankingSort['direction'];

export { rankingSortSchema, SORT_DIRECTIONS, SORT_KEYS };
export type { RankingSort, SortDirection, SortKey };
