/*
 * DurationCandidate Type
 * One search result of a duration API (HowLongToBeat). The user picks the right one.
 */

import type { Minutes } from '../value-objects/Minutes';

/**
 * One search result of a duration API, durations already converted to minutes
 * (an unknown duration, 0 in HLTB, is null)
 * @interface
 */
interface DurationCandidate {
  title: string;
  hltbMain: Minutes | null;
  hltbMainExtra: Minutes | null;
  hltbCompletionist: Minutes | null;
}

export type { DurationCandidate };
