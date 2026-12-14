/*
 * Metadata review: what a result would bring to a game, field by field
 */

import { describe, it, expect } from 'vitest';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { metadataRows } from '../../../presentation/forms/metadataReview';
import { EN } from '../../../presentation/i18n/en';
import { makeGame } from '../../domain/gameFactory';
import { candidate } from '../pages/pageTest';

describe('metadataRows', () => {
  it('fills the empty fields of a game, in the order of the sheet', () => {
    const rows = metadataRows(makeGame(), candidate(9767, 'Hollow Knight'), EN);
    expect(rows).toEqual([
      { field: 'metascore', current: null, proposed: '87', kind: 'fill' },
      { field: 'bannerUrl', current: null, proposed: 'https://media.rawg.io/9767.jpg', kind: 'fill' },
      { field: 'releaseDate', current: null, proposed: '2017-02-24', kind: 'fill' },
      { field: 'rawgId', current: null, proposed: '9767', kind: 'fill' },
    ]);
  });

  it('offers to replace a different value, and says when the value is the same', () => {
    const game = makeGame({ metascore: createMetascore(50), rawgId: 9767 });
    const rows = metadataRows(game, candidate(9767, 'Hollow Knight'), EN);
    expect(rows.find((row) => row.field === 'metascore')).toEqual({ field: 'metascore', current: '50', proposed: '87', kind: 'replace' });
    expect(rows.find((row) => row.field === 'rawgId')?.kind).toBe('same');
  });

  it('leaves out what the API does not know: an API never empties a field', () => {
    const rows = metadataRows(
      makeGame({ metascore: createMetascore(50) }),
      candidate(1, 'X', { metascore: null, coverUrl: null, bannerUrl: null, releaseDate: null }),
      EN
    );
    expect(rows.map((row) => row.field)).toEqual(['rawgId']);
  });

  it('shows the proposed release state with its label, always as a replacement', () => {
    const rows = metadataRows(makeGame(), candidate(1, 'X', { releaseState: 'tba' }), EN);
    expect(rows.find((row) => row.field === 'releaseState')).toEqual({
      field: 'releaseState',
      current: EN.releaseState.released,
      proposed: EN.releaseState.tba,
      kind: 'replace',
    });
  });

  it('proposes the cover and the banner of an IGDB result, each on its own row', () => {
    const igdb = candidate(14593, 'X', { provider: 'igdb', coverUrl: 'https://igdb/cover.jpg', bannerUrl: 'https://igdb/art.jpg' });
    const rows = metadataRows(makeGame({ bannerUrl: 'mine.jpg' }), igdb, EN);
    expect(rows.find((row) => row.field === 'coverUrl')).toMatchObject({ current: null, proposed: 'https://igdb/cover.jpg', kind: 'fill' });
    expect(rows.find((row) => row.field === 'bannerUrl')).toMatchObject({ current: 'mine.jpg', proposed: 'https://igdb/art.jpg', kind: 'replace' });
  });

  it('proposes the IGDB id for an IGDB result', () => {
    const rows = metadataRows(makeGame(), candidate(14593, 'X', { provider: 'igdb' }), EN);
    expect(rows.map((row) => row.field)).toContain('igdbId');
    expect(rows.map((row) => row.field)).not.toContain('rawgId');
  });
});
