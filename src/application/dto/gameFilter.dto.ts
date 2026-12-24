/*
 * Game filter DTO
 * Criteria of the ranking view. A missing or empty criterion does not filter.
 * Values of one criterion are alternatives (OR); criteria combine (AND).
 */

import { z } from 'zod';
import { GAME_MODES } from '../../domain/value-objects/GameMode';
import { PLAY_STATUSES } from '../../domain/value-objects/PlayStatus';
import { RELEASE_STATES } from '../../domain/value-objects/ReleaseState';

const gameFilterSchema = z.strictObject({
  /** True keeps the owned games only and leaves out the wish list; false or missing keeps both */
  ownedOnly: z.boolean().optional(),
  /** Source ids; null stands for "no source", which covers the wish list */
  sourceIds: z.array(z.string().nullable()).optional(),
  statuses: z.array(z.enum(PLAY_STATUSES)).optional(),
  releaseStates: z.array(z.enum(RELEASE_STATES)).optional(),
  /** Platform ids; null stands for "no platform" */
  platformIds: z.array(z.string().nullable()).optional(),
  /** Bounds included; a game without Metascore is left out as soon as a bound is set */
  metascoreMin: z.number().nullable().optional(),
  metascoreMax: z.number().nullable().optional(),
  /** The game has at least one of these modes */
  gameModes: z.array(z.enum(GAME_MODES)).optional(),
  /** The game has at least one of these genres */
  genreIds: z.array(z.string()).optional(),
  /** Part of the title, case and accents ignored */
  title: z.string().optional(),
});

type GameFilter = z.input<typeof gameFilterSchema>;

export { gameFilterSchema };
export type { GameFilter };
