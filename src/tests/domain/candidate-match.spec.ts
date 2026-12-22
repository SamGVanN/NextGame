/*
 * Candidate match tests: the code picks a result only when one candidate has exactly the typed title,
 * and, when filling missing metadata, by the id already known or by the release year
 */

import { describe, it, expect } from 'vitest';
import { comparableTitle, findCandidateForGame, findExactMatch } from '../../domain/services/candidateMatch.service';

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

describe('findCandidateForGame', () => {
  /** A search result: id, title, release date */
  const result = (externalId: number, title: string, releaseDate: string | null = null) => ({
    externalId,
    title,
    releaseDate,
  });
  const game = (overrides: Partial<Parameters<typeof findCandidateForGame>[0]> = {}) => ({
    title: 'DOOM',
    releaseDate: null,
    rawgId: null,
    igdbId: null,
    ...overrides,
  });
  const doom = [result(1, 'DOOM', '1993-12-10'), result(2, 'DOOM', '2016-05-13'), result(3, 'DOOM Eternal', '2020-03-20')];

  it('takes the result with the id the game already has on this API, whatever its title', () => {
    expect(findCandidateForGame(game({ rawgId: 3 }), 'rawg', doom)?.externalId).toBe(3);
    expect(findCandidateForGame(game({ igdbId: 2 }), 'igdb', doom)?.externalId).toBe(2);
  });

  it('takes nothing when the known id is not among the results, even with an exact title', () => {
    expect(findCandidateForGame(game({ title: 'DOOM Eternal', rawgId: 99 }), 'rawg', doom)).toBeNull();
  });

  it('ignores the id of the other API', () => {
    expect(findCandidateForGame(game({ title: 'DOOM Eternal', igdbId: 99 }), 'rawg', doom)?.externalId).toBe(3);
  });

  it('takes the only result with exactly the title of the game', () => {
    expect(findCandidateForGame(game({ title: 'doom eternal' }), 'rawg', doom)?.externalId).toBe(3);
  });

  it('settles several exact titles by the release year of the game', () => {
    expect(findCandidateForGame(game({ releaseDate: '2016-01-01' }), 'rawg', doom)?.externalId).toBe(2);
    expect(findCandidateForGame(game({ releaseDate: '1993-12-10' }), 'igdb', doom)?.externalId).toBe(1);
  });

  it('lets the user choose when the year settles nothing', () => {
    expect(findCandidateForGame(game(), 'rawg', doom)).toBeNull();
    expect(findCandidateForGame(game({ releaseDate: '2005-01-01' }), 'rawg', doom)).toBeNull();
    const sameYear = [result(1, 'DOOM', '2016-05-13'), result(2, 'Doom', '2016-11-01'), result(3, 'DOOM', null)];
    expect(findCandidateForGame(game({ releaseDate: '2016-05-13' }), 'rawg', sameYear)).toBeNull();
  });

  it('never uses the year to pick a result whose title differs', () => {
    expect(findCandidateForGame(game({ title: 'Doom 2016', releaseDate: '2016-05-13' }), 'rawg', doom)).toBeNull();
  });

  it('takes nothing without results', () => {
    expect(findCandidateForGame(game({ releaseDate: '2016-05-13' }), 'rawg', [])).toBeNull();
    expect(findCandidateForGame(game({ rawgId: 2 }), 'rawg', [])).toBeNull();
  });
});
