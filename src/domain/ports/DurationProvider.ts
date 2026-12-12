/*
 * DurationProvider Port
 * A duration API: HowLongToBeat (implemented in phase 05)
 */

import type { DurationCandidate } from '../types/DurationCandidate';

/**
 * A duration API
 * @interface
 */
interface DurationProvider {
  /**
   * Searches game durations by title
   * @param title The title typed by the user
   * @returns The candidates, for the user to choose from
   */
  search(title: string): Promise<DurationCandidate[]>;
}

export type { DurationProvider };
