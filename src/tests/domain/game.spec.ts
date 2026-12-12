/*
 * Game Entity Tests
 * Factory defaults and invariants of createGame()
 */

import { describe, it, expect } from 'vitest';
import { createGame } from '../../domain/entities/Game';
import { createManualRank, type ManualRank } from '../../domain/value-objects/ManualRank';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createHLTB } from '../../domain/value-objects/HLTB';
import type { Platform } from '../../domain/value-objects/Platform';
import type { Genre } from '../../domain/value-objects/Genre';
import { ValidationError } from '../../domain/errors/ValidationError';

type GameParams = Parameters<typeof createGame>[0];

function params(overrides: Partial<GameParams> = {}): GameParams {
  return {
    id: 'game-1',
    title: 'Elden Ring',
    owned: true,
    manualRank: createManualRank(1),
    platform: 'PC',
    genres: ['RPG'],
    ...overrides,
  };
}

describe('createGame', () => {
  describe('defaults', () => {
    it('fills optional fields', () => {
      const game = createGame(params());
      expect(game.metascore).toBeNull();
      expect(game.hltbMain).toBeNull();
      expect(game.hltbCompletionist).toBeNull();
      expect(game.notes).toBe('');
      expect(game.createdAt).toBeInstanceOf(Date);
      expect(game.updatedAt).toEqual(game.createdAt);
    });

    it('keeps the dates it is given', () => {
      const createdAt = new Date('2026-01-01T00:00:00Z');
      const updatedAt = new Date('2026-02-01T00:00:00Z');
      const game = createGame(params({ createdAt, updatedAt }));
      expect(game.createdAt).toBe(createdAt);
      expect(game.updatedAt).toBe(updatedAt);
    });
  });

  describe('zero values are kept, not turned into null', () => {
    it('keeps a metascore of 0', () => {
      expect(createGame(params({ metascore: createMetascore(0) })).metascore).toBe(0);
    });

    it('keeps durations of 0', () => {
      const game = createGame(params({ hltbMain: createHLTB(0), hltbCompletionist: createHLTB(0) }));
      expect(game.hltbMain).toBe(0);
      expect(game.hltbCompletionist).toBe(0);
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

  it.each(['', '  '])('rejects the blank id %j', (id) => {
    expect(() => createGame(params({ id }))).toThrow(ValidationError);
  });

  // Values that bypassed the value-object factories, as unchecked data from storage would
  describe('re-checks values that bypassed the factories', () => {
    it.each([0, 1.5, Number.NaN])('rejects the manual rank %d', (rank) => {
      const manualRank = rank as ManualRank;
      expect(() => createGame(params({ manualRank }))).toThrow(ValidationError);
    });

    it('rejects an unknown platform', () => {
      const platform = 'Dreamcast' as Platform;
      expect(() => createGame(params({ platform }))).toThrow(ValidationError);
    });

    it('rejects an unknown genre', () => {
      const genres = ['RPG', 'Visual Novel'] as Genre[];
      expect(() => createGame(params({ genres }))).toThrow(ValidationError);
    });
  });

  it('does not share the genres array with the caller', () => {
    const genres: Genre[] = ['RPG'];
    const game = createGame(params({ genres }));
    genres.push('Action');
    expect(game.genres).toEqual(['RPG']);
  });
});
