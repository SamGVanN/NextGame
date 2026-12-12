/*
 * changedGames and gameIn tests
 */

import { describe, it, expect } from 'vitest';
import { changedGames, gameIn } from '../../../application/services/changedGames.service';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { collection, storedGame, testId } from '../testDependencies';

describe('changedGames', () => {
  it('keeps the new and changed objects only', () => {
    const before = collection();
    const changed = { ...before[1], title: 'Changed' };
    const added = storedGame(40);
    const after = [before[0], changed, ...before.slice(2), added];
    expect(changedGames(before, after)).toEqual([changed, added]);
  });
});

describe('gameIn', () => {
  it('finds a game, or raises a NotFoundError', () => {
    expect(gameIn(collection(), testId(2)).title).toBe('Game 2');
    expect(() => gameIn(collection(), testId(900))).toThrow(NotFoundError);
  });
});
