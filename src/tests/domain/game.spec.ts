/*
 * Game Entity Tests
 * Factory defaults and one test per invariant of domain-model.md
 */

import { describe, it, expect } from 'vitest';
import { createGame, isRankableGame, type Game } from '../../domain/entities/Game';
import type { ManualRank } from '../../domain/value-objects/ManualRank';
import { createMetascore, type Metascore } from '../../domain/value-objects/Metascore';
import { createMinutes, type Minutes } from '../../domain/value-objects/Minutes';
import { createPersonalRating, type PersonalRating } from '../../domain/value-objects/PersonalRating';
import type { GameMode } from '../../domain/value-objects/GameMode';
import type { PlayStatus } from '../../domain/value-objects/PlayStatus';
import type { ReleaseState } from '../../domain/value-objects/ReleaseState';
import { ValidationError } from '../../domain/errors/ValidationError';
import { GENRE_ACTION, GENRE_RPG, SOURCE_STEAM, gameParams as params, makeGame, rank } from './gameFactory';

describe('createGame', () => {
  describe('defaults', () => {
    it('fills optional fields', () => {
      const game = createGame(params());
      expect(game).toMatchObject({
        sourceId: null,
        genreIds: [],
        gameModes: [],
        metascore: null,
        hltbMain: null,
        hltbMainExtra: null,
        hltbCompletionist: null,
        rating: null,
        timePlayed: null,
        notes: '',
        coverUrl: null,
        bannerUrl: null,
        releaseDate: null,
        rawgId: null,
        igdbId: null,
      });
      expect(game.createdAt).toBeInstanceOf(Date);
      expect(game.updatedAt).toEqual(game.createdAt);
    });

    it('keeps every field it is given', () => {
      const createdAt = new Date('2026-01-01T00:00:00Z');
      const updatedAt = new Date('2026-02-01T00:00:00Z');
      const full = params({
        status: 'playing',
        releaseState: 'early_access',
        sourceId: SOURCE_STEAM,
        genreIds: [GENRE_RPG, GENRE_ACTION],
        gameModes: ['pvp', 'pve'],
        metascore: createMetascore(94),
        hltbMain: createMinutes(3600),
        hltbMainExtra: createMinutes(5400),
        hltbCompletionist: createMinutes(7200),
        rating: createPersonalRating(8.5),
        timePlayed: createMinutes(120),
        notes: 'Avec les amis',
        coverUrl: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg',
        bannerUrl: 'https://media.rawg.io/banner.jpg',
        releaseDate: '2022-02-25',
        rawgId: 326243,
        igdbId: 119133,
        createdAt,
        updatedAt,
      });
      expect(createGame(full)).toEqual(full);
    });
  });

  describe('zero values are kept, not turned into null', () => {
    it('keeps a metascore, durations, rating and time played of 0', () => {
      const zero = createMinutes(0);
      const game = createGame(
        params({
          metascore: createMetascore(0),
          hltbMain: zero,
          hltbMainExtra: zero,
          hltbCompletionist: zero,
          rating: createPersonalRating(0),
          timePlayed: zero,
        })
      );
      expect([game.metascore, game.hltbMain, game.hltbMainExtra, game.hltbCompletionist]).toEqual([0, 0, 0, 0]);
      expect([game.rating, game.timePlayed]).toEqual([0, 0]);
    });
  });

  describe('id', () => {
    it.each(['', 'game-1', '0b6f6c62-3f4e-1d5a-9a43-7c1d2e3f4a5b'])('rejects %j, not a UUID v4', (id) => {
      expect(() => createGame(params({ id }))).toThrow(ValidationError);
    });
  });

  describe('title', () => {
    it('is trimmed', () => {
      expect(createGame(params({ title: '  Hades  ' })).title).toBe('Hades');
    });

    it.each(['', '   '])('rejects the blank title %j', (title) => {
      expect(() => createGame(params({ title }))).toThrow(ValidationError);
    });
  });

  describe('manual rank and status', () => {
    it.each(['todo', 'started', 'playing', 'later'] as const)('requires a rank for a %s game', (status) => {
      expect(createGame(params({ status, manualRank: rank(3) })).manualRank).toBe(3);
      expect(() => createGame(params({ status, manualRank: null }))).toThrow(ValidationError);
    });

    it.each(['finished', 'abandoned'] as const)('refuses a rank for a %s game', (status) => {
      expect(createGame(params({ status, manualRank: null })).manualRank).toBeNull();
      expect(() => createGame(params({ status, manualRank: rank(1) }))).toThrow(ValidationError);
    });
  });

  describe('source and ownership', () => {
    it('keeps the source of an owned game', () => {
      expect(createGame(params({ owned: true, sourceId: SOURCE_STEAM })).sourceId).toBe(SOURCE_STEAM);
    });

    it('accepts an owned game without source', () => {
      expect(createGame(params({ owned: true, sourceId: null })).sourceId).toBeNull();
    });

    it('refuses a source on a game that is not owned', () => {
      expect(() => createGame(params({ owned: false, sourceId: SOURCE_STEAM }))).toThrow(ValidationError);
    });
  });

  describe('references to user-managed lists', () => {
    it('rejects a platform id that is not a UUID v4', () => {
      expect(() => createGame(params({ platformId: 'PC' }))).toThrow(ValidationError);
    });

    it('accepts a game without platform, given as null or left out', () => {
      expect(createGame(params({ platformId: null })).platformId).toBeNull();
      const { platformId: _left, ...withoutPlatform } = params();
      expect(createGame(withoutPlatform).platformId).toBeNull();
    });

    it('rejects a source id that is not a UUID v4', () => {
      expect(() => createGame(params({ sourceId: 'Steam' }))).toThrow(ValidationError);
    });

    it('rejects a genre id that is not a UUID v4', () => {
      expect(() => createGame(params({ genreIds: [GENRE_RPG, 'RPG'] }))).toThrow(ValidationError);
    });

    it('refuses a duplicate genre instead of dropping it', () => {
      expect(() => createGame(params({ genreIds: [GENRE_RPG, GENRE_RPG] }))).toThrow(ValidationError);
    });
  });

  describe('game modes', () => {
    it('refuses a duplicate mode instead of dropping it', () => {
      expect(() => createGame(params({ gameModes: ['coop', 'coop'] }))).toThrow(ValidationError);
    });
  });

  describe('release date', () => {
    it.each(['2025-02-30', '25/02/2022', '2022-02-25T00:00:00Z'])('rejects %j', (releaseDate) => {
      expect(() => createGame(params({ releaseDate }))).toThrow(ValidationError);
    });
  });

  describe('external ids', () => {
    it.each([0, -3, 1.5, Number.NaN])('rejects the RAWG id %d', (rawgId) => {
      expect(() => createGame(params({ rawgId }))).toThrow(ValidationError);
    });

    it.each([0, -3, 1.5, Number.POSITIVE_INFINITY])('rejects the IGDB id %d', (igdbId) => {
      expect(() => createGame(params({ igdbId }))).toThrow(ValidationError);
    });
  });

  // Values that bypassed the value-object factories, as unchecked data from storage would
  describe('re-checks values that bypassed the factories', () => {
    it.each([0, 1.5, Number.NaN])('rejects the manual rank %d', (value) => {
      expect(() => createGame(params({ manualRank: value as ManualRank }))).toThrow(ValidationError);
    });

    it('rejects an unknown status', () => {
      expect(() => createGame(params({ status: 'En cours' as PlayStatus }))).toThrow(ValidationError);
    });

    it('rejects an unknown release state', () => {
      expect(() => createGame(params({ releaseState: 'beta' as ReleaseState }))).toThrow(ValidationError);
    });

    it('rejects an unknown game mode', () => {
      expect(() => createGame(params({ gameModes: ['PvP/PvE' as GameMode] }))).toThrow(ValidationError);
    });

    it('rejects an out-of-range metascore', () => {
      expect(() => createGame(params({ metascore: 101 as Metascore }))).toThrow(ValidationError);
    });

    it.each(['hltbMain', 'hltbMainExtra', 'hltbCompletionist', 'timePlayed'] as const)(
      'rejects a fractional %s',
      (field) => {
        expect(() => createGame(params({ [field]: 1.5 as Minutes }))).toThrow(ValidationError);
      }
    );

    it('rejects a rating that is not a half point', () => {
      expect(() => createGame(params({ rating: 7.3 as PersonalRating }))).toThrow(ValidationError);
    });
  });

  it('does not share the genre and mode arrays with the caller', () => {
    const genreIds = [GENRE_RPG];
    const gameModes: GameMode[] = ['solo'];
    const game = createGame(params({ genreIds, gameModes }));
    genreIds.push(GENRE_ACTION);
    gameModes.push('coop');
    expect(game.genreIds).toEqual([GENRE_RPG]);
    expect(game.gameModes).toEqual(['solo']);
  });
});

describe('isRankableGame', () => {
  it('is true for a rankable status', () => {
    expect(isRankableGame(makeGame({ status: 'later' }))).toBe(true);
  });

  it('is false for a finished game', () => {
    expect(isRankableGame(makeGame({ status: 'finished', manualRank: null }))).toBe(false);
  });

  it('throws on a rankable game without rank, which createGame() forbids', () => {
    const corrupted: Game = { ...makeGame(), manualRank: null };
    expect(() => isRankableGame(corrupted)).toThrow(ValidationError);
  });
});
