/*
 * Release state proposed by an API tests: TBA when announced or still to come, released once the
 * date is past, nothing when the API says nothing
 */

import { describe, it, expect } from 'vitest';
import { proposeReleaseState } from '../../domain/services/releaseState.service';

const TODAY = '2026-12-25';

describe('proposeReleaseState', () => {
  it('proposes TBA when the API announces the game, whatever its date', () => {
    expect(proposeReleaseState({ tba: true, releaseDate: null }, TODAY)).toBe('tba');
    expect(proposeReleaseState({ tba: true, releaseDate: '2020-01-01' }, TODAY)).toBe('tba');
  });

  it('proposes TBA for a release date still to come', () => {
    expect(proposeReleaseState({ tba: false, releaseDate: '2026-12-26' }, TODAY)).toBe('tba');
  });

  it('proposes released for a release date that is past, or today', () => {
    expect(proposeReleaseState({ tba: false, releaseDate: '2017-02-24' }, TODAY)).toBe('released');
    expect(proposeReleaseState({ tba: false, releaseDate: TODAY }, TODAY)).toBe('released');
  });

  it('proposes nothing when the API gives neither TBA nor a date', () => {
    expect(proposeReleaseState({ tba: false, releaseDate: null }, TODAY)).toBeNull();
  });
});
