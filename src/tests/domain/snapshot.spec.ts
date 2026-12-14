/*
 * assertConsistentSnapshot tests: the rules that span several objects of a backup
 */

import { describe, it, expect } from 'vitest';
import { createReferenceItem, type ReferenceItem } from '../../domain/entities/ReferenceItem';
import { ValidationError } from '../../domain/errors/ValidationError';
import { assertConsistentSnapshot } from '../../domain/services/snapshot.service';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';
import { GENRE_ACTION, GENRE_RPG, PLATFORM_PC, SOURCE_STEAM, makeGame, rank } from './gameFactory';

const PLATFORM_SWITCH = '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e';
const MISSING = '00000000-0000-4000-8000-000000000000';

function item(id: string, label: string, sortOrder: number, archived = false): ReferenceItem {
  return createReferenceItem({ id, label, sortOrder, archived });
}

/** A consistent library: two owned games, one wished, one finished, an archived platform */
function snapshot(overrides: Partial<DataSnapshot> = {}): DataSnapshot {
  return {
    platforms: [item(PLATFORM_PC, 'PC', 0), item(PLATFORM_SWITCH, 'Switch', 1, true)],
    sources: [item(SOURCE_STEAM, 'Steam', 0)],
    genres: [item(GENRE_RPG, 'RPG', 0), item(GENRE_ACTION, 'Action', 1)],
    games: [
      makeGame({ title: 'A', manualRank: rank(2), sourceId: SOURCE_STEAM, genreIds: [GENRE_RPG, GENRE_ACTION] }),
      makeGame({ title: 'B', manualRank: rank(1), platformId: PLATFORM_SWITCH }),
      makeGame({ title: 'C', owned: false, manualRank: rank(1) }),
      makeGame({ title: 'D', status: 'finished', manualRank: null }),
    ],
    ...overrides,
  };
}

function refusal(data: DataSnapshot): string {
  try {
    assertConsistentSnapshot(data);
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationError);
    return (error as ValidationError).message;
  }
  throw new Error('The snapshot was accepted');
}

describe('assertConsistentSnapshot', () => {
  it('accepts a consistent library, archived entries included', () => {
    expect(() => assertConsistentSnapshot(snapshot())).not.toThrow();
  });

  it('accepts an empty library', () => {
    expect(() => assertConsistentSnapshot({ platforms: [], sources: [], genres: [], games: [] })).not.toThrow();
  });

  it.each(['platforms', 'sources', 'genres'] as const)('refuses an id that appears twice in %s', (list) => {
    const base = snapshot();
    const first = base[list][0]!;
    const data = { ...base, [list]: [...base[list], item(first.id, 'Other', 5)] };
    expect(refusal(data)).toBe(`${list}: id ${first.id} appears twice`);
  });

  it('refuses a game id that appears twice', () => {
    const base = snapshot();
    const copy = { ...base.games[3]!, title: 'Copy' };
    expect(refusal({ ...base, games: [...base.games, copy] })).toBe(`games: id ${copy.id} appears twice`);
  });

  it('refuses a label that appears twice in a list, case ignored', () => {
    const base = snapshot();
    const genres = [...base.genres, item('2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f', 'rpg', 2)];
    expect(refusal({ ...base, genres })).toBe('genres: Label already used in this list: RPG');
  });

  it.each([
    { field: 'platformId', list: 'platforms', overrides: { platformId: MISSING } },
    { field: 'sourceId', list: 'sources', overrides: { sourceId: MISSING } },
    { field: 'genreIds', list: 'genres', overrides: { genreIds: [GENRE_RPG, MISSING] } },
  ])('refuses a game whose $field is not in $list', ({ list, overrides }) => {
    const base = snapshot();
    const broken = makeGame({ title: 'Broken', manualRank: rank(3), ...overrides });
    expect(refusal({ ...base, games: [...base.games, broken] })).toBe(
      `Game "Broken" (${broken.id}) uses ${MISSING}, which is not in ${list}`
    );
  });

  it('accepts a game without platform', () => {
    const base = snapshot();
    const games = [...base.games, makeGame({ title: 'E', manualRank: rank(3), platformId: null })];
    expect(() => assertConsistentSnapshot({ ...base, games })).not.toThrow();
  });

  it('refuses a gap in the ranks of the owned games', () => {
    const base = snapshot();
    const games = [...base.games, makeGame({ title: 'E', manualRank: rank(4) })];
    expect(refusal({ ...base, games })).toBe(
      'Ranks of the owned games must be 1 to 3 without gap or duplicate, got 1, 2, 4'
    );
  });

  it('refuses a duplicate rank in the wish list', () => {
    const base = snapshot();
    const games = [...base.games, makeGame({ title: 'E', owned: false, manualRank: rank(1) })];
    expect(refusal({ ...base, games })).toBe('Ranks of the wish list must be 1 to 2 without gap or duplicate, got 1, 1');
  });
});
