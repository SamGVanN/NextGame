/*
 * filterGames tests: each criterion alone, combined, the ranking order and positions kept
 */

import { describe, it, expect } from 'vitest';
import { filterGames, searchGameLists } from '../../../application/services/filterGames.service';
import type { GameLists } from '../../../application/use-cases/listGames.useCase';
import type { GameFilter } from '../../../application/dto/gameFilter.dto';
import type { Ranking } from '../../../application/use-cases/getRanking.useCase';
import type { Game, RankableGame } from '../../../domain/entities/Game';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { rankGames } from '../../../domain/services/ranking.service';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { GENRE_ACTION, GENRE_RPG, PLATFORM_PC, SOURCE_STEAM, rank } from '../../domain/gameFactory';
import { PLATFORM_SWITCH, storedGame } from '../testDependencies';

/**
 * Ranking positions: Elden Ring 1, Hades 2, Celeste 3 (wish list), Hollow Knight 4.
 * Portal is finished.
 */
function games(): Game[] {
  return [
    storedGame(1, {
      title: 'Élden Ring', manualRank: rank(1), sourceId: SOURCE_STEAM, genreIds: [GENRE_RPG],
      gameModes: ['solo'], metascore: createMetascore(90),
    }),
    storedGame(2, {
      title: 'Hades', manualRank: rank(2), platformId: PLATFORM_SWITCH, genreIds: [GENRE_ACTION],
      gameModes: ['coop', 'pvp'], status: 'playing', releaseState: 'early_access',
    }),
    storedGame(3, {
      title: 'Celeste', owned: false, manualRank: rank(1), genreIds: [GENRE_RPG, GENRE_ACTION],
      gameModes: ['pve'], metascore: createMetascore(75), status: 'later', releaseState: 'tba',
    }),
    storedGame(4, {
      title: 'Hollow Knight', manualRank: rank(3), sourceId: SOURCE_STEAM, metascore: createMetascore(60),
      status: 'started', releaseState: 'demo',
    }),
    storedGame(5, {
      title: 'Portal', manualRank: null, sourceId: SOURCE_STEAM, metascore: createMetascore(80), status: 'finished',
    }),
  ];
}

/** The ranking view of games(), finished games shown */
function ranking(): Ranking {
  const all = games();
  return { ranked: rankGames(all), finished: all.filter((game) => game.status === 'finished') };
}

/**
 * Titles kept, ranked ones as [title, position, place among the games kept]
 * @param filter The criteria
 */
function kept(filter: GameFilter) {
  const result = filterGames(ranking(), filter);
  return {
    ranked: result.ranked.map((entry, index) => [entry.game.title, entry.position, index + 1]),
    finished: result.finished.map((game) => game.title),
  };
}

/** Titles of the ranked games kept */
function rankedTitles(filter: GameFilter): string[] {
  return filterGames(ranking(), filter).ranked.map((entry) => entry.game.title);
}

describe('filterGames without criteria', () => {
  it('keeps every game, each in its place', () => {
    expect(kept({})).toEqual({
      ranked: [['Élden Ring', 1, 1], ['Hades', 2, 2], ['Celeste', 3, 3], ['Hollow Knight', 4, 4]],
      finished: ['Portal'],
    });
  });

  it('ignores empty lists, null bounds and a blank title', () => {
    const empty: GameFilter = {
      sourceIds: [], statuses: [], releaseStates: [], platformIds: [], gameModes: [], genreIds: [],
      metascoreMin: null, metascoreMax: null, title: '   ', ownedOnly: false,
    };
    expect(kept(empty)).toEqual(kept({}));
  });
});

describe('filterGames, one criterion at a time', () => {
  it('keeps the owned games only, leaving out the wish list, positions unchanged', () => {
    expect(kept({ ownedOnly: true })).toEqual({
      ranked: [['Élden Ring', 1, 1], ['Hades', 2, 2], ['Hollow Knight', 4, 3]],
      finished: ['Portal'],
    });
  });

  it('filters by source, in ranking order, positions unchanged', () => {
    expect(kept({ sourceIds: [SOURCE_STEAM] })).toEqual({
      ranked: [['Élden Ring', 1, 1], ['Hollow Knight', 4, 2]],
      finished: ['Portal'],
    });
  });

  it('filters the games without source, the wish list included', () => {
    expect(kept({ sourceIds: [null] })).toEqual({ ranked: [['Hades', 2, 1], ['Celeste', 3, 2]], finished: [] });
  });

  it('filters by status, finished games included', () => {
    expect(rankedTitles({ statuses: ['playing', 'later'] })).toEqual(['Hades', 'Celeste']);
    expect(kept({ statuses: ['finished'] })).toEqual({ ranked: [], finished: ['Portal'] });
  });

  it('filters by release state', () => {
    expect(rankedTitles({ releaseStates: ['tba', 'demo'] })).toEqual(['Celeste', 'Hollow Knight']);
  });

  it('filters by platform', () => {
    expect(kept({ platformIds: [PLATFORM_SWITCH] })).toEqual({ ranked: [['Hades', 2, 1]], finished: [] });
    expect(rankedTitles({ platformIds: [PLATFORM_PC, PLATFORM_SWITCH] })).toHaveLength(4);
  });

  it('filters by minimum Metascore, leaving out games without one', () => {
    expect(kept({ metascoreMin: 70 })).toEqual({
      ranked: [['Élden Ring', 1, 1], ['Celeste', 3, 2]],
      finished: ['Portal'],
    });
  });

  it('filters by maximum Metascore, leaving out games without one', () => {
    expect(rankedTitles({ metascoreMax: 75 })).toEqual(['Celeste', 'Hollow Knight']);
  });

  it('includes both Metascore bounds', () => {
    expect(rankedTitles({ metascoreMin: 75, metascoreMax: 75 })).toEqual(['Celeste']);
  });

  it('filters by game mode: at least one of them', () => {
    expect(rankedTitles({ gameModes: ['pvp', 'pve'] })).toEqual(['Hades', 'Celeste']);
  });

  it('filters by genre: at least one of them', () => {
    expect(rankedTitles({ genreIds: [GENRE_RPG] })).toEqual(['Élden Ring', 'Celeste']);
    expect(rankedTitles({ genreIds: [GENRE_RPG, GENRE_ACTION] })).toEqual(['Élden Ring', 'Hades', 'Celeste']);
  });

  it('searches the title ignoring case and accents', () => {
    expect(rankedTitles({ title: 'elden' })).toEqual(['Élden Ring']);
    expect(rankedTitles({ title: ' HOLLOW ' })).toEqual(['Hollow Knight']);
    expect(rankedTitles({ title: 'ÉS' })).toEqual(['Hades', 'Celeste']);
    expect(rankedTitles({ title: 'zelda' })).toEqual([]);
  });
});

describe('filterGames, combined criteria', () => {
  it('keeps the games that meet every criterion', () => {
    expect(rankedTitles({ platformIds: [PLATFORM_PC], genreIds: [GENRE_RPG] })).toEqual(['Élden Ring', 'Celeste']);
    expect(kept({ platformIds: [PLATFORM_PC], genreIds: [GENRE_RPG], metascoreMax: 80 })).toEqual({
      ranked: [['Celeste', 3, 1]],
      finished: [],
    });
  });

  it('keeps nothing when the criteria exclude each other', () => {
    expect(kept({ platformIds: [PLATFORM_SWITCH], sourceIds: [SOURCE_STEAM] })).toEqual({ ranked: [], finished: [] });
  });
});

describe('filterGames input', () => {
  it('never modifies the ranking given', () => {
    const view = ranking();
    const copy = structuredClone(view);
    filterGames(view, { title: 'hades' });
    expect(view).toEqual(copy);
  });

  it('refuses a malformed filter', () => {
    // `as`: malformed filter on purpose
    expect(() => filterGames(ranking(), { statuses: ['done'] } as unknown as GameFilter)).toThrow(ValidationError);
    expect(() => filterGames(ranking(), { metascoreMin: '70' } as unknown as GameFilter)).toThrow(ValidationError);
  });
});

describe('filterGames, games without platform', () => {
  it('finds them with null, alone or beside a platform', () => {
    const all = [...games(), storedGame(6, { title: 'Outer Wilds', manualRank: rank(4), platformId: null })];
    const view: Ranking = { ranked: rankGames(all), finished: all.filter((game) => game.status === 'finished') };
    const titles = (filter: GameFilter) => new Set(filterGames(view, filter).ranked.map((entry) => entry.game.title));
    expect(titles({ platformIds: [null] })).toEqual(new Set(['Outer Wilds']));
    expect(titles({ platformIds: [null, PLATFORM_SWITCH] })).toEqual(new Set(['Hades', 'Outer Wilds']));
    expect(titles({ platformIds: [PLATFORM_PC] }).has('Outer Wilds')).toBe(false);
  });
});

describe('searchGameLists', () => {
  /** Owned: Hades (1), Hollow Knight (2), Celeste finished; wish list: Hadès II (1), Ōkami finished */
  function lists(): GameLists {
    return {
      owned: {
        ranked: [
          storedGame(1, { title: 'Hades', manualRank: rank(1) }) as RankableGame,
          storedGame(2, { title: 'Hollow Knight', manualRank: rank(2) }) as RankableGame,
        ],
        unranked: [storedGame(3, { title: 'Celeste', status: 'finished', manualRank: null })],
      },
      wishlist: {
        ranked: [storedGame(11, { title: 'Hadès II', owned: false, sourceId: null, manualRank: rank(1) }) as RankableGame],
        unranked: [storedGame(12, { title: 'Ōkami', owned: false, sourceId: null, status: 'finished', manualRank: null })],
      },
    };
  }

  const titles = (found: GameLists) => ({
    owned: [...found.owned.ranked, ...found.owned.unranked].map((game) => game.title),
    wishlist: [...found.wishlist.ranked, ...found.wishlist.unranked].map((game) => game.title),
  });

  it('keeps every game for an empty search', () => {
    expect(searchGameLists(lists(), '')).toEqual(lists());
    expect(searchGameLists(lists(), '   ')).toEqual(lists());
  });

  it('keeps the games of both lists whose title contains the search, case and accents ignored', () => {
    expect(titles(searchGameLists(lists(), ' HADES '))).toEqual({ owned: ['Hades'], wishlist: ['Hadès II'] });
  });

  it('searches the finished and abandoned games too', () => {
    expect(titles(searchGameLists(lists(), 'okam'))).toEqual({ owned: [], wishlist: ['Ōkami'] });
    expect(titles(searchGameLists(lists(), 'cel'))).toEqual({ owned: ['Celeste'], wishlist: [] });
  });

  it('keeps the order and the ranks of the games kept', () => {
    const found = searchGameLists(lists(), 'h');
    expect(found.owned.ranked.map((game) => [game.title, game.manualRank])).toEqual([
      ['Hades', 1],
      ['Hollow Knight', 2],
    ]);
  });

  it('keeps nothing when no title matches, and leaves the lists given untouched', () => {
    const given = lists();
    expect(titles(searchGameLists(given, 'zelda'))).toEqual({ owned: [], wishlist: [] });
    expect(given).toEqual(lists());
  });
});
