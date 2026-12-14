/*
 * Game form: the values of the sheet, the input of addGame, and what changed on a stored game
 */

import { describe, it, expect } from 'vitest';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import type { MetadataCandidate } from '../../../domain/types/MetadataCandidate';
import {
  formFromCandidate,
  formFromGame,
  gameEdit,
  isComplete,
  isEmptyEdit,
  newGameForm,
  toAddGameInput,
} from '../../../presentation/forms/gameForm';
import { GENRE_ACTION, GENRE_RPG, PLATFORM_PC, SOURCE_STEAM, makeGame } from '../../domain/gameFactory';
import { createMinutes } from '../../../domain/value-objects/Minutes';

const CANDIDATE: MetadataCandidate = {
  provider: 'rawg',
  externalId: 9767,
  title: 'Hollow Knight',
  metascore: createMetascore(87),
  coverUrl: null,
  bannerUrl: 'https://media.rawg.io/hk.jpg',
  releaseDate: '2017-02-24',
  releaseState: null,
  platformNames: ['PC'],
};

function storedGame() {
  return makeGame({
    title: 'Hollow Knight',
    sourceId: SOURCE_STEAM,
    genreIds: [GENRE_RPG, GENRE_ACTION],
    gameModes: ['solo'],
    hltbMain: createMinutes(1590),
    coverUrl: 'https://images.igdb.com/hk.jpg',
    bannerUrl: 'https://media.rawg.io/hk.jpg',
    releaseDate: '2017-02-24',
  });
}

describe('game form', () => {
  it('starts a new game in the chosen list, to do, released, without platform', () => {
    const form = newGameForm(false, 'Hades');
    expect(form).toMatchObject({ title: 'Hades', owned: false, status: 'todo', releaseState: 'released', platformId: null });
  });

  it('requires a title only: the platform may wait', () => {
    expect(isComplete({ ...newGameForm(true, '  '), platformId: PLATFORM_PC })).toBe(false);
    expect(toAddGameInput(newGameForm(true, '  '))).toBeNull();
    expect(isComplete(newGameForm(true, 'Hades'))).toBe(true);
    expect(toAddGameInput(newGameForm(true, 'Hades'))).toMatchObject({ title: 'Hades', platformId: null });
  });

  it('builds the input of addGame, durations in minutes and empty texts as null', () => {
    const form = { ...newGameForm(true, 'Hades'), platformId: PLATFORM_PC, sourceId: SOURCE_STEAM, hltbMain: 22.5 };
    expect(toAddGameInput(form)).toMatchObject({
      title: 'Hades',
      owned: true,
      status: 'todo',
      platformId: PLATFORM_PC,
      sourceId: SOURCE_STEAM,
      hltbMain: 1350,
      coverUrl: null,
      bannerUrl: null,
      releaseDate: null,
    });
  });

  it('never sends a source for a game that is not owned', () => {
    const form = { ...newGameForm(false, 'Hades'), platformId: PLATFORM_PC, sourceId: SOURCE_STEAM };
    expect(toAddGameInput(form)?.sourceId).toBeNull();
  });

  it('fills a new game from the chosen result, title included', () => {
    const form = formFromCandidate({ ...newGameForm(true, 'hollow'), platformId: PLATFORM_PC }, CANDIDATE);
    expect(form).toMatchObject({
      title: 'Hollow Knight',
      platformId: PLATFORM_PC,
      metascore: 87,
      coverUrl: '',
      bannerUrl: 'https://media.rawg.io/hk.jpg',
      releaseDate: '2017-02-24',
      releaseState: 'released',
      rawgId: 9767,
      igdbId: null,
    });
  });

  it('takes the proposed release state, an IGDB id, and empty values from a result', () => {
    const igdb: MetadataCandidate = { ...CANDIDATE, provider: 'igdb', externalId: 14593, metascore: null, coverUrl: null, bannerUrl: null, releaseDate: null, releaseState: 'tba' };
    expect(formFromCandidate(newGameForm(true), igdb)).toMatchObject({
      releaseState: 'tba',
      igdbId: 14593,
      rawgId: null,
      metascore: null,
      coverUrl: '',
      bannerUrl: '',
      releaseDate: '',
    });
  });

  it('shows a stored game with its durations in hours', () => {
    const form = formFromGame(storedGame());
    expect(form).toMatchObject({
      title: 'Hollow Knight',
      hltbMain: 26.5,
      hltbMainExtra: null,
      coverUrl: 'https://images.igdb.com/hk.jpg',
      bannerUrl: 'https://media.rawg.io/hk.jpg',
    });
    expect(formFromGame(makeGame())).toMatchObject({ coverUrl: '', bannerUrl: '' });
  });

  it('finds no change in an untouched sheet, whatever the order of the lists', () => {
    const game = storedGame();
    const form = { ...formFromGame(game), genreIds: [GENRE_ACTION, GENRE_RPG] };
    const edit = gameEdit(game, form);
    expect(edit).toEqual({ changes: {} });
    expect(isEmptyEdit(edit)).toBe(true);
  });

  it('gives the possession, the status and each changed field apart', () => {
    const game = storedGame();
    const form = { ...formFromGame(game), owned: false, status: 'finished' as const, notes: 'done', hltbMain: 30, genreIds: [GENRE_RPG] };
    const edit = gameEdit(game, form);
    expect(edit).toEqual({
      owned: false,
      status: 'finished',
      changes: { sourceId: null, notes: 'done', hltbMain: 1800, genreIds: [GENRE_RPG] },
    });
    expect(isEmptyEdit(edit)).toBe(false);
  });

  it('notices a list of the same length with other values, and an emptied text', () => {
    const game = storedGame();
    const edit = gameEdit(game, { ...formFromGame(game), genreIds: [GENRE_RPG, PLATFORM_PC], releaseDate: ' ' });
    expect(edit.changes).toEqual({ genreIds: [GENRE_RPG, PLATFORM_PC], releaseDate: null });
  });

  it('is not empty when only the possession or only the status changes', () => {
    const game = storedGame();
    expect(isEmptyEdit(gameEdit(game, { ...formFromGame(game), status: 'playing' }))).toBe(false);
    expect(isEmptyEdit({ owned: true, changes: {} })).toBe(false);
  });

  it('removes the platform when the sheet has none: the platform may wait', () => {
    const game = storedGame();
    expect(gameEdit(game, { ...formFromGame(game), platformId: null }).changes).toEqual({ platformId: null });
  });
});
