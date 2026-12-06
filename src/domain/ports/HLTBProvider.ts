/*
 * HLTBProvider Port
 * Defines the interface for HowLongToBeat API provider
 */

import type { HLTBData } from '../types/HLTBData';

/**
 * Interface for HowLongToBeat provider operations
 * @interface
 */
interface HLTBProvider {
  /**
   * Searches for game duration data by title
   * @param title The game title to search for
   * @returns Promise resolving to an array of HLTB data
   */
  search(title: string): Promise<HLTBData[]>;
}

export type { HLTBProvider };