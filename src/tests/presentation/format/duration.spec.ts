/*
 * Durations: stored in minutes, typed and shown in decimal hours
 */

import { describe, it, expect } from 'vitest';
import { formatDuration, hoursToMinutes, minutesToHours } from '../../../presentation/format/duration';
import { EN } from '../../../presentation/i18n/en';

describe('durations', () => {
  it('turns minutes into hours with two decimals at most', () => {
    expect(minutesToHours(750)).toBe(12.5);
    expect(minutesToHours(0)).toBe(0);
    expect(minutesToHours(125)).toBe(2.08);
    expect(minutesToHours(null)).toBeNull();
  });

  it('turns hours into whole minutes', () => {
    expect(hoursToMinutes(12.5)).toBe(750);
    expect(hoursToMinutes(0.01)).toBe(1);
    expect(hoursToMinutes(null)).toBeNull();
  });

  it('gives 0, not -0, for a tiny negative input, and leaves a real negative one to the domain', () => {
    expect(Object.is(hoursToMinutes(-0.001), 0)).toBe(true);
    expect(hoursToMinutes(-1)).toBe(-60);
  });

  it('gives back the same minutes after a round trip through the hours', () => {
    for (let minutes = 0; minutes <= 6000; minutes += 1) {
      expect(hoursToMinutes(minutesToHours(minutes))).toBe(minutes);
    }
  });

  it('shows a duration in hours, or a dash when it is unknown', () => {
    expect(formatDuration(750, EN)).toBe('12.5 h');
    expect(formatDuration(null, EN)).toBe('—');
  });
});
