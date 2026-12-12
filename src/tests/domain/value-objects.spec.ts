/*
 * Value Objects Tests
 * Invariants of every domain value object
 */

import { describe, it, expect } from 'vitest';
import { createManualRank } from '../../domain/value-objects/ManualRank';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createHLTB } from '../../domain/value-objects/HLTB';
import { createDuration } from '../../domain/value-objects/Duration';
import { createMinutes } from '../../domain/value-objects/Minutes';
import { createPersonalRating } from '../../domain/value-objects/PersonalRating';
import { PLATFORMS, createPlatform, isPlatform } from '../../domain/value-objects/Platform';
import { GENRES, createGenre } from '../../domain/value-objects/Genre';
import { SOURCES, createSource } from '../../domain/value-objects/Source';
import { GAME_STATUSES, createGameStatus } from '../../domain/value-objects/GameStatus';
import { GAME_MODES, createGameMode } from '../../domain/value-objects/GameMode';
import { ValidationError } from '../../domain/errors/ValidationError';

const NOT_FINITE = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

describe('ManualRank', () => {
  it.each([1, 2, 1000])('accepts the integer %d', (value) => {
    expect(createManualRank(value)).toBe(value);
  });

  it.each([0, -1, 1.5, ...NOT_FINITE])('rejects %d', (value) => {
    expect(() => createManualRank(value)).toThrow(ValidationError);
  });
});

describe('Metascore', () => {
  it.each([0, 50, 100])('accepts %d', (value) => {
    expect(createMetascore(value)).toBe(value);
  });

  it('accepts null (unknown score)', () => {
    expect(createMetascore(null)).toBeNull();
  });

  it.each([-1, 101, 85.7, ...NOT_FINITE])('rejects %d', (value) => {
    expect(() => createMetascore(value)).toThrow(ValidationError);
  });
});

describe('HLTB', () => {
  it.each([0, 1, 6000])('accepts %d minutes', (value) => {
    expect(createHLTB(value)).toBe(value);
  });

  it('accepts null (unknown duration)', () => {
    expect(createHLTB(null)).toBeNull();
  });

  it.each([-1, 12.5, ...NOT_FINITE])('rejects %d', (value) => {
    expect(() => createHLTB(value)).toThrow(ValidationError);
  });
});

describe('Minutes', () => {
  it.each([0, 1, 6000])('accepts %d minutes', (value) => {
    expect(createMinutes(value)).toBe(value);
  });

  it('accepts null (unknown duration)', () => {
    expect(createMinutes(null)).toBeNull();
  });

  it.each([-1, 12.5, ...NOT_FINITE])('rejects %d', (value) => {
    expect(() => createMinutes(value)).toThrow(ValidationError);
  });
});

describe('PersonalRating', () => {
  it.each([0, 0.5, 7, 7.5, 10])('accepts %d', (value) => {
    expect(createPersonalRating(value)).toBe(value);
  });

  it('accepts null (not rated)', () => {
    expect(createPersonalRating(null)).toBeNull();
  });

  it.each([-0.5, 10.5, 7.25, 7.1, ...NOT_FINITE])('rejects %d', (value) => {
    expect(() => createPersonalRating(value)).toThrow(ValidationError);
  });
});

describe('Duration', () => {
  it('accepts partial durations', () => {
    expect(createDuration({ main: 600 })).toEqual({ main: 600 });
    expect(createDuration({})).toEqual({});
  });

  it('returns a copy, not the input object', () => {
    const input = { main: 600, completionist: 1200, all: 900 };
    const duration = createDuration(input);
    expect(duration).toEqual(input);
    expect(duration).not.toBe(input);
  });

  it.each([
    { main: -1 },
    { completionist: Number.NaN },
    { all: 1.5 },
  ])('rejects %o', (value) => {
    expect(() => createDuration(value)).toThrow(ValidationError);
  });
});

// Every enumeration must accept every value of its own type (including 'Other') and reject the rest
describe.each([
  { name: 'Platform', values: PLATFORMS, create: createPlatform },
  { name: 'Genre', values: GENRES, create: createGenre },
  { name: 'Source', values: SOURCES, create: createSource },
  { name: 'GameStatus', values: GAME_STATUSES, create: createGameStatus },
  { name: 'GameMode', values: GAME_MODES, create: createGameMode },
])('$name', ({ values, create }) => {
  it('accepts every allowed value', () => {
    for (const value of values) {
      expect(create(value)).toBe(value);
    }
  });

  it.each(['', 'unknown', ' PC'])('rejects %j', (value) => {
    expect(() => create(value)).toThrow(ValidationError);
  });
});

describe('enumerations containing Other', () => {
  it('accepts Other wherever the type declares it', () => {
    expect(createPlatform('Other')).toBe('Other');
    expect(createGenre('Other')).toBe('Other');
    expect(createSource('Other')).toBe('Other');
  });

  it('exposes a type guard', () => {
    expect(isPlatform('PC')).toBe(true);
    expect(isPlatform('pc')).toBe(false);
  });
});
