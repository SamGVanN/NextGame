/*
 * Enrichment rules tests: empty fields filled, filled fields replaced only when ticked, never emptied
 */

import { describe, it, expect } from 'vitest';
import { FILLABLE_FIELDS, hasFieldToFill, pickEnrichment, proposeMetadata } from '../../domain/services/enrichment.service';
import type { GameMetadata } from '../../domain/types/GameMetadata';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { makeGame } from './gameFactory';

const RAWG: GameMetadata = {
  provider: 'rawg',
  externalId: 9767,
  title: 'Hollow Knight',
  metascore: createMetascore(87),
  coverUrl: null,
  bannerUrl: 'https://rawg/banner.jpg',
  releaseDate: '2017-02-24',
  releaseState: 'tba',
};

const IGDB: GameMetadata = {
  provider: 'igdb',
  externalId: 14593,
  title: 'Hollow Knight',
  metascore: null,
  coverUrl: 'https://igdb/cover.jpg',
  bannerUrl: 'https://igdb/artwork.jpg',
  releaseDate: null,
  releaseState: null,
};

describe('proposeMetadata', () => {
  it('proposes the RAWG id with the metadata, never the title', () => {
    expect(proposeMetadata(RAWG)).toEqual({
      metascore: 87,
      coverUrl: null,
      bannerUrl: 'https://rawg/banner.jpg',
      releaseDate: '2017-02-24',
      releaseState: 'tba',
      rawgId: 9767,
    });
  });

  it('proposes the IGDB id for an IGDB result', () => {
    expect(proposeMetadata({ ...RAWG, provider: 'igdb', externalId: 14593 })).toMatchObject({ igdbId: 14593 });
    expect(proposeMetadata({ ...RAWG, provider: 'igdb' })).not.toHaveProperty('rawgId');
  });
});

describe('pickEnrichment', () => {
  const empty = makeGame({ releaseState: 'released' });
  const filled = makeGame({
    metascore: createMetascore(80),
    coverUrl: 'mine.jpg',
    bannerUrl: 'my-banner.jpg',
    releaseDate: '2017-03-01',
    releaseState: 'released',
    rawgId: 1,
    igdbId: 2,
  });

  it('fills every empty field', () => {
    expect(pickEnrichment(empty, proposeMetadata(RAWG), [])).toEqual({
      metascore: 87,
      bannerUrl: 'https://rawg/banner.jpg',
      releaseDate: '2017-02-24',
      rawgId: 9767,
    });
  });

  it('fills the cover and the banner of an IGDB result, each on its own', () => {
    expect(pickEnrichment(empty, proposeMetadata(IGDB), [])).toEqual({
      coverUrl: 'https://igdb/cover.jpg',
      bannerUrl: 'https://igdb/artwork.jpg',
      igdbId: 14593,
    });
    const withBanner = makeGame({ releaseState: 'released', bannerUrl: 'my-banner.jpg' });
    expect(pickEnrichment(withBanner, proposeMetadata(IGDB), [])).toEqual({
      coverUrl: 'https://igdb/cover.jpg',
      igdbId: 14593,
    });
    expect(pickEnrichment(withBanner, proposeMetadata(IGDB), ['bannerUrl'])).toMatchObject({
      bannerUrl: 'https://igdb/artwork.jpg',
    });
  });

  it('never replaces a filled field that is not ticked', () => {
    expect(pickEnrichment(filled, proposeMetadata(RAWG), [])).toEqual({});
  });

  it('replaces only the filled fields that are ticked', () => {
    expect(pickEnrichment(filled, proposeMetadata(RAWG), ['metascore', 'releaseState'])).toEqual({
      metascore: 87,
      releaseState: 'tba',
    });
  });

  it('changes the release state, never empty, only when ticked', () => {
    expect(pickEnrichment(empty, { releaseState: 'tba' }, [])).toEqual({});
    expect(pickEnrichment(empty, { releaseState: 'tba' }, ['releaseState'])).toEqual({ releaseState: 'tba' });
  });

  it('never empties a field, even ticked, when the API does not know the value', () => {
    const unknown = { metascore: null, coverUrl: null, bannerUrl: null, releaseDate: null, releaseState: null, rawgId: null };
    expect(
      pickEnrichment(filled, unknown, ['metascore', 'coverUrl', 'bannerUrl', 'releaseDate', 'releaseState', 'rawgId'])
    ).toEqual({});
  });

  it('does not count a value equal to the current one as a change', () => {
    expect(pickEnrichment(filled, { metascore: createMetascore(80), rawgId: 1 }, ['metascore', 'rawgId'])).toEqual({});
  });
});

describe('hasFieldToFill', () => {
  const complete = makeGame({
    metascore: createMetascore(80),
    coverUrl: 'mine.jpg',
    bannerUrl: 'my-banner.jpg',
    releaseDate: '2017-03-01',
    rawgId: 1,
    igdbId: 2,
  });

  it('finds nothing to fill on a complete game', () => {
    expect(hasFieldToFill(complete, 'rawg')).toBe(false);
    expect(hasFieldToFill(complete, 'igdb')).toBe(false);
  });

  it('looks only at the fields each API fills', () => {
    expect(FILLABLE_FIELDS.rawg).toEqual(['metascore', 'bannerUrl', 'releaseDate', 'rawgId']);
    expect(FILLABLE_FIELDS.igdb).toEqual(['coverUrl', 'bannerUrl', 'releaseDate', 'igdbId']);
    for (const field of ['metascore', 'bannerUrl', 'releaseDate', 'rawgId'] as const) {
      expect(hasFieldToFill(makeGame({ ...complete, [field]: null }), 'rawg'), field).toBe(true);
    }
    for (const field of ['coverUrl', 'bannerUrl', 'releaseDate', 'igdbId'] as const) {
      expect(hasFieldToFill(makeGame({ ...complete, [field]: null }), 'igdb'), field).toBe(true);
    }
  });

  it('ignores a field the API cannot fill: no cover on RAWG, no Metascore on IGDB', () => {
    expect(hasFieldToFill(makeGame({ ...complete, coverUrl: null }), 'rawg')).toBe(false);
    expect(hasFieldToFill(makeGame({ ...complete, metascore: null }), 'igdb')).toBe(false);
  });
});
