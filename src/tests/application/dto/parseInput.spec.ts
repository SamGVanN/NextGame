/*
 * parseInput and DTO schema tests
 */

import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { parseInput } from '../../../application/dto/parseInput';
import { addGameSchema, updateGameSchema } from '../../../application/dto/game.dto';
import { ValidationError } from '../../../domain/errors/ValidationError';

describe('parseInput', () => {
  const schema = z.strictObject({ title: z.string(), tags: z.array(z.string()) });

  it('returns the validated input', () => {
    expect(parseInput(schema, { title: 'Hades', tags: ['rogue'] })).toEqual({ title: 'Hades', tags: ['rogue'] });
  });

  it('raises a ValidationError naming each invalid field', () => {
    const parsing = () => parseInput(schema, { title: 3, tags: ['ok', 4] });
    expect(parsing).toThrow(ValidationError);
    expect(parsing).toThrow(/^title: .+; tags\.1: .+$/);
  });

  it('reports an input that is not an object without a field name', () => {
    expect(() => parseInput(schema, null)).toThrow(/^Invalid input: expected object, received null$/);
  });
});

describe('game schemas', () => {
  const minimal = { title: 'Hades', owned: true, platformId: 'p', status: 'todo', releaseState: 'released' };

  it('accept a minimal new game', () => {
    expect(parseInput(addGameSchema, minimal)).toEqual(minimal);
  });

  it('refuse a rank chosen by the caller for a new game', () => {
    expect(() => parseInput(addGameSchema, { ...minimal, manualRank: 1 })).toThrow(/manualRank/);
  });

  it.each(['owned', 'status', 'manualRank', 'id', 'createdAt'])(
    'refuse a change of %s through updateGame',
    (field) => {
      const input = { gameId: 'g', changes: { [field]: 1 } };
      expect(() => parseInput(updateGameSchema, input)).toThrow(ValidationError);
    }
  );

  it('accept an empty or partial change', () => {
    expect(parseInput(updateGameSchema, { gameId: 'g', changes: {} })).toEqual({ gameId: 'g', changes: {} });
    const partial = { gameId: 'g', changes: { metascore: null, notes: 'Great' } };
    expect(parseInput(updateGameSchema, partial)).toEqual(partial);
  });
});
