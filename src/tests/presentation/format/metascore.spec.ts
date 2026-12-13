/*
 * Colour of a Metascore: green from 75, yellow from 50, red below
 */

import { describe, it, expect } from 'vitest';
import { metascoreTone } from '../../../presentation/format/metascore';

describe('metascoreTone', () => {
  it.each([
    [100, 'success'],
    [75, 'success'],
    [74, 'warning'],
    [50, 'warning'],
    [49, 'danger'],
    [0, 'danger'],
  ])('gives %i the tone %s', (score, tone) => {
    expect(metascoreTone(score)).toBe(tone);
  });
});
