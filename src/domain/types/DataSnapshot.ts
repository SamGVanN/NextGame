/*
 * DataSnapshot Type
 * Every piece of user data at one point in time: what a backup holds and what an import restores.
 */

import type { Game } from '../entities/Game';
import type { ReferenceItem } from '../entities/ReferenceItem';

/**
 * The whole library: the three user-managed lists (archived entries included) and the games
 * @interface
 */
interface DataSnapshot {
  platforms: ReferenceItem[];
  sources: ReferenceItem[];
  genres: ReferenceItem[];
  games: Game[];
}

export type { DataSnapshot };
