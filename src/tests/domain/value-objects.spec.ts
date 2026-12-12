/*
 * Value Objects Tests
 * Invariants of every domain value object
 */

import { describe, it, expect } from 'vitest';
import { createManualRank } from '../../domain/value-objects/ManualRank';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createMinutes } from '../../domain/value-objects/Minutes';
import { createPersonalRating } from '../../domain/value-objects/PersonalRating';
import { GAME_MODES, GAME_MODE_LABELS, createGameMode } from '../../domain/value-objects/GameMode';
import {
  PLAY_STATUSES,
  PLAY_STATUS_LABELS,
  createPlayStatus,
  isRankableStatus,
} from '../../domain/value-objects/PlayStatus';
import {
  RELEASE_STATES,
  RELEASE_STATE_LABELS,
  createReleaseState,
} from '../../domain/value-objects/ReleaseState';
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

// Every enumeration must accept every value of its own type and reject the rest
describe.each([
  { name: 'GameMode', values: GAME_MODES, create: createGameMode },
  { name: 'PlayStatus', values: PLAY_STATUSES, create: createPlayStatus },
  { name: 'ReleaseState', values: RELEASE_STATES, create: createReleaseState },
])('$name', ({ values, create }) => {
  it('accepts every allowed value', () => {
    for (const value of values) {
      expect(create(value)).toBe(value);
    }
  });

  it.each(['', 'unknown', ' PC', 'TODO', 'Solo'])('rejects %j', (value) => {
    expect(() => create(value)).toThrow(ValidationError);
  });
});

// Fixed enumerations store English codes and show French labels: every code needs a label
describe.each([
  { name: 'GameMode', values: GAME_MODES, labels: GAME_MODE_LABELS },
  { name: 'PlayStatus', values: PLAY_STATUSES, labels: PLAY_STATUS_LABELS },
  { name: 'ReleaseState', values: RELEASE_STATES, labels: RELEASE_STATE_LABELS },
])('$name labels', ({ values, labels }) => {
  it('has exactly one non-empty label per code', () => {
    expect(Object.keys(labels).sort()).toEqual([...values].sort());
    for (const label of Object.values(labels)) {
      expect(label.trim()).not.toBe('');
    }
  });
});

describe('isRankableStatus', () => {
  it.each(['todo', 'started', 'playing', 'later'] as const)('ranks %s games', (status) => {
    expect(isRankableStatus(status)).toBe(true);
  });

  it.each(['finished', 'abandoned'] as const)('does not rank %s games', (status) => {
    expect(isRankableStatus(status)).toBe(false);
  });
});
