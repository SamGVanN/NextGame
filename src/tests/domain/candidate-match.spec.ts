/*
 * Candidate match tests: the code picks a result only when one candidate has exactly the typed title
 */

import { describe, it, expect } from 'vitest';
import { comparableTitle, findExactMatch } from '../../domain/services/candidateMatch.service';

const candidates = (...titles: string[]) => titles.map((title, index) => ({ id: index + 1, title }));

describe('comparableTitle', () => {
  it('ignores case, accents and punctuation', () => {
    expect(comparableTitle("  Ōkami — HD: l'Épopée!  ")).toBe('okami hd l epopee');
  });

  it('keeps digits and letters of any alphabet', () => {
    expect(comparableTitle('Ведьмак 3')).toBe('ведьмак 3');
  });
});

describe('findExactMatch', () => {
  it('picks the only candidate with the typed title, wherever it is in the list', () => {
    const results = candidates('Hollow Knight: Silksong', 'Hollow Knight-Scene Design', 'Hollow Knight');
    expect(findExactMatch('hollow knight', results)).toEqual({ id: 3, title: 'Hollow Knight' });
  });

  it('matches a title typed without its punctuation or accents', () => {
    const results = candidates('The Witcher 3: Wild Hunt', 'The Witcher 3 Wild Hunt - Complete Edition');
    expect(findExactMatch('the witcher 3 wild hunt', results)?.id).toBe(1);
    expect(findExactMatch('Okami', candidates('Ōkami', 'Ōkami HD'))?.id).toBe(1);
  });

  it('lets the user choose when several candidates have the typed title', () => {
    expect(findExactMatch('DOOM', candidates('DOOM', 'Doom', 'DOOM Eternal'))).toBeNull();
  });

  it('lets the user choose when no candidate has the typed title', () => {
    expect(findExactMatch('witcher 3', candidates('The Witcher 3: Wild Hunt', 'The Witcher 3 REDkit'))).toBeNull();
    expect(findExactMatch('Hollow Knight', [])).toBeNull();
  });

  it('never picks anything for a title made of punctuation only', () => {
    expect(findExactMatch('!!!', candidates('!!!', '???'))).toBeNull();
  });
});
