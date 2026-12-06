/*
 * HLTBData Type
 * Represents HowLongToBeat data for games
 */

/**
 * Type representing HowLongToBeat data for games
 * @interface
 */
interface HLTBData {
  title: string;
  hltbMain?: number;        // Minutes
  hltbCompletionist?: number; // Minutes
  source: 'hltb';
}

export type { HLTBData };