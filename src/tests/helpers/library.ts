/*
 * Test helper: a library that exercises every field of the backup format.
 * Not a spec file: shared by the backup tests.
 */

import { createReferenceItem, type ReferenceItem } from '../../domain/entities/ReferenceItem';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createMinutes } from '../../domain/value-objects/Minutes';
import { createPersonalRating } from '../../domain/value-objects/PersonalRating';
import { makeGame, rank } from '../domain/gameFactory';

/** Ids of the library, stable so that tests can name them */
const LIBRARY_IDS = {
  pc: 'e1000000-0000-4000-8000-000000000001',
  amiga: 'e1000000-0000-4000-8000-000000000002',
  gog: 'e2000000-0000-4000-8000-000000000001',
  origin: 'e2000000-0000-4000-8000-000000000002',
  rpg: 'e3000000-0000-4000-8000-000000000001',
  shooter: 'e3000000-0000-4000-8000-000000000002',
  zombies: 'e3000000-0000-4000-8000-000000000003',
} as const;

function item(id: string, label: string, sortOrder: number, archived = false): ReferenceItem {
  return createReferenceItem({ id, label, sortOrder, archived });
}

/**
 * A library with an archived entry in each list, still used by a game, and games of both lists:
 * one with every optional field filled, one finished, one on the wish list with zero values and
 * no platform yet
 */
function fullLibrary(): DataSnapshot {
  const ids = LIBRARY_IDS;
  return {
    platforms: [item(ids.pc, 'PC', 0), item(ids.amiga, 'Amiga', 1, true)],
    sources: [item(ids.gog, 'GOG', 0), item(ids.origin, 'Origin', 1, true)],
    genres: [item(ids.rpg, 'RPG', 0), item(ids.shooter, 'Shooter', 1), item(ids.zombies, 'Zombies', 2, true)],
    games: [
      makeGame({
        id: 'e4000000-0000-4000-8000-000000000001',
        title: 'Elden Ring',
        manualRank: rank(1),
        platformId: ids.pc,
        sourceId: ids.origin,
        genreIds: [ids.zombies, ids.rpg],
        gameModes: ['pvp', 'solo'],
        status: 'playing',
        releaseState: 'early_access',
        metascore: createMetascore(96),
        hltbMain: createMinutes(3540),
        hltbMainExtra: createMinutes(6060),
        hltbCompletionist: createMinutes(8280),
        rating: createPersonalRating(9.5),
        timePlayed: createMinutes(4321),
        notes: "Notes avec 'apostrophes', \"guillemets\", accents é et\nretour à la ligne",
        coverUrl: 'https://images.igdb.com/igdb/image/upload/t_cover_big/elden-ring.jpg',
        bannerUrl: 'https://media.rawg.io/media/games/elden-ring.jpg',
        releaseDate: '2022-02-25',
        rawgId: 326243,
        igdbId: 119133,
        createdAt: new Date('2026-01-02T03:04:05.678Z'),
        updatedAt: new Date('2026-12-12T12:00:00.000Z'),
      }),
      makeGame({
        id: 'e4000000-0000-4000-8000-000000000002',
        title: 'Turrican',
        manualRank: null,
        platformId: ids.amiga,
        status: 'finished',
        createdAt: new Date('2025-05-05T05:05:05.000Z'),
        updatedAt: new Date('2025-06-06T06:06:06.000Z'),
      }),
      makeGame({
        id: 'e4000000-0000-4000-8000-000000000003',
        title: 'Doom',
        owned: false,
        manualRank: rank(1),
        platformId: null,
        genreIds: [ids.shooter],
        metascore: createMetascore(0),
        rating: createPersonalRating(0),
        timePlayed: createMinutes(0),
        releaseState: 'tba',
        createdAt: new Date('2025-07-07T07:07:07.000Z'),
        updatedAt: new Date('2025-07-07T07:07:07.000Z'),
      }),
    ],
  };
}

export { LIBRARY_IDS, fullLibrary };
