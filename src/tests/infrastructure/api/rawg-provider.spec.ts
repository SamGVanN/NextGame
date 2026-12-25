/*
 * RawgProvider tests: recorded answers served by a fake HTTP client, no network.
 * Normal result, no result, invalid answer, HTTP error, unreachable API, missing key, and the
 * key kept out of every message and log.
 */

import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { RAWG_GAMES_URL, RawgProvider, localToday } from '../../../infrastructure/api/rawg/RawgProvider';
import { FakeHttp } from '../../fakes/FakeHttp';
import { InMemorySettingsRepository } from '../../fakes/InMemorySettingsRepository';
import { MemoryLogger } from '../../fakes/MemoryLogger';
import { fixture, recordedError } from '../../helpers/fixtures';

const KEY = 'test-rawg-key/+&=42';

/** The day of the tests: the recorded games are all released before it */
const TODAY = '2026-12-25';

function setup(key: string | null = KEY) {
  const http = new FakeHttp();
  const logger = new MemoryLogger();
  const provider = new RawgProvider({
    fetch: http.fetch,
    settings: new InMemorySettingsRepository({ rawgApiKey: key }),
    logger,
    today: () => TODAY,
  });
  return { http, logger, provider };
}

/** The search answer with its first game changed */
function searchWithFirstGame(change: Record<string, unknown>) {
  const body = structuredClone(fixture('rawg/search.json')) as { results: Record<string, unknown>[] };
  Object.assign(body.results[0]!, change);
  return body;
}

/** Runs a search that must fail, and returns its error */
async function failure(provider: RawgProvider): Promise<ProviderError> {
  const error = await provider.search('Hollow Knight').catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ProviderError);
  return error as ProviderError;
}

describe('RawgProvider', () => {
  it('turns a search answer into candidates', async () => {
    const { http, logger, provider } = setup();
    http.replyJson(200, fixture('rawg/search.json'));

    const candidates = await provider.search('Hollow Knight');

    expect(candidates).toEqual([
      {
        provider: 'rawg',
        externalId: 9767,
        title: 'Hollow Knight',
        metascore: 88,
        coverUrl: null,
        bannerUrl: 'https://media.rawg.io/media/games/4cf/4cfc6b7f1850590a4634b08bfab308ab.jpg',
        releaseDate: '2017-02-23',
        releaseState: 'released',
        platformNames: ['PC', 'Xbox One', 'PlayStation 4', 'Nintendo Switch', 'macOS', 'Linux'],
      },
      {
        provider: 'rawg',
        externalId: 292844,
        title: 'Hollow Knight: Silksong',
        metascore: null,
        coverUrl: null,
        bannerUrl: 'https://media.rawg.io/media/games/27c/27cd8b7dead05a870f8a514a9a1915ad.jpg',
        releaseDate: '2025-09-04',
        releaseState: 'released',
        platformNames: ['PC', 'PlayStation 5', 'Xbox One', 'PlayStation 4', 'Xbox Series S/X', 'Nintendo Switch', 'macOS', 'Linux'],
      },
      {
        provider: 'rawg',
        externalId: 703361,
        title: 'Hollow Knight-Scene Design',
        metascore: null,
        coverUrl: null,
        bannerUrl: 'https://media.rawg.io/media/screenshots/000/000eb16b1d4c99c7f9d215af989a333e.jpg',
        releaseDate: '2021-12-01',
        releaseState: 'released',
        platformNames: ['PC'],
      },
    ]);
    expect(logger.entries).toEqual([]);
  });

  it('proposes the TBA state for a game RAWG announces, and leaves out what RAWG does not know', async () => {
    const { http, provider } = setup();
    http.replyJson(
      200,
      searchWithFirstGame({ tba: true, released: null, background_image: null, metacritic: null, platforms: null })
    );

    expect((await provider.search('Hollow Knight'))[0]).toEqual({
      provider: 'rawg',
      externalId: 9767,
      title: 'Hollow Knight',
      metascore: null,
      coverUrl: null,
      bannerUrl: null,
      releaseDate: null,
      releaseState: 'tba',
      platformNames: [],
    });
  });

  it('proposes the TBA state for a game whose release date is still to come', async () => {
    const { http, provider } = setup();
    http.replyJson(200, searchWithFirstGame({ tba: false, released: '2027-03-01' }));

    expect((await provider.search('Hollow Knight'))[0]).toMatchObject({ releaseDate: '2027-03-01', releaseState: 'tba' });
  });

  it('takes the current day of this computer by default', async () => {
    expect(localToday(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const http = new FakeHttp();
    const provider = new RawgProvider({ fetch: http.fetch, settings: new InMemorySettingsRepository({ rawgApiKey: KEY }), logger: new MemoryLogger() });
    http.replyJson(200, searchWithFirstGame({ tba: false, released: '9999-12-31' }));
    expect((await provider.search('Hollow Knight'))[0]).toMatchObject({ releaseState: 'tba' });
  });

  it('accepts a game whose optional fields are absent', async () => {
    const { http, provider } = setup();
    http.replyJson(200, { results: [{ id: 1, name: 'Bare' }] });

    expect(await provider.search('Bare')).toEqual([
      { provider: 'rawg', externalId: 1, title: 'Bare', metascore: null, coverUrl: null, bannerUrl: null, releaseDate: null, releaseState: null,
        platformNames: [] },
    ]);
  });

  it('sends one GET with the key, the title and the page size, without redirection and with a timeout', async () => {
    const { http, provider } = setup();
    http.replyJson(200, fixture('rawg/search-empty.json'));

    await provider.search('Hollow Knight');

    expect(http.requests).toHaveLength(1);
    const [request] = http.requests;
    const url = new URL(request!.url);
    expect(`${url.origin}${url.pathname}`).toBe(RAWG_GAMES_URL);
    expect(Object.fromEntries(url.searchParams)).toEqual({ key: KEY, search: 'Hollow Knight', page_size: '10' });
    expect(request).toMatchObject({ method: 'GET', maxRedirections: 0, hasTimeout: true });
  });

  it('returns no candidate when RAWG knows no such game', async () => {
    const { http, logger, provider } = setup();
    http.replyJson(200, fixture('rawg/search-empty.json'));

    expect(await provider.search('zzqx no such game')).toEqual([]);
    expect(logger.entries).toEqual([]);
  });

  describe('refuses an invalid answer with an explicit error, logged, never half-filled data', () => {
    it.each([
      ['an id that is not a number', { id: 'x' }, 'results.0.id'],
      ['a missing name', { name: undefined }, 'results.0.name'],
      ['an impossible date', { released: '2017-02-30' }, 'results.0.released'],
      ['platforms in another shape', { platforms: ['PC'] }, 'results.0.platforms.0'],
    ])('%s', async (_case, change, path) => {
      const { http, logger, provider } = setup();
      http.replyJson(200, searchWithFirstGame(change));

      const error = await failure(provider);

      expect(error.kind).toBe('unexpected_response');
      expect(error.provider).toBe('rawg');
      expect(error.message).toContain('RAWG answered in an unexpected format');
      expect(error.message).toContain(path);
      expect(logger.entries).toEqual([{ level: 'error', message: `RAWG: ${error.message}` }]);
    });

    it('an answer without results', async () => {
      const { http, provider } = setup();
      http.replyJson(200, { detail: 'Not found.' });
      expect((await failure(provider)).message).toContain('results');
    });

    it('a Metascore out of range, refused by the domain', async () => {
      const { http, logger, provider } = setup();
      http.replyJson(200, searchWithFirstGame({ metacritic: 120 }));

      const error = await failure(provider);

      expect(error.kind).toBe('unexpected_response');
      expect(error.message).toContain('RAWG sent a value NextGame refuses');
      expect(error.message).toContain('120');
      expect(logger.entries).toHaveLength(1);
    });

    it('a body that is not JSON', async () => {
      const { http, provider } = setup();
      http.replyText(200, '<html>Maintenance</html>');

      const error = await failure(provider);

      expect(error.kind).toBe('unexpected_response');
      expect(error.message).toContain('RAWG answered something that is not JSON');
    });
  });

  describe('HTTP errors', () => {
    it('a refused key says to check it in the settings', async () => {
      const { http, logger, provider } = setup();
      const { status, body } = recordedError('rawg/invalid-key.json');
      http.replyJson(status, body);

      const error = await failure(provider);

      expect(error.kind).toBe('invalid_credentials');
      expect(error.message).toBe('RAWG refused the API key: check it in Settings');
      expect(logger.entries).toEqual([{ level: 'info', message: `RAWG: ${error.message}` }]);
    });

    it.each([403])('status %i is a refused key too', async (status) => {
      const { http, provider } = setup();
      http.replyJson(status, {});
      expect((await failure(provider)).kind).toBe('invalid_credentials');
    });

    it.each([429, 500, 503])('status %i is an unexpected answer, logged as an error', async (status) => {
      const { http, logger, provider } = setup();
      http.replyText(status, 'Server error');

      const error = await failure(provider);

      expect(error.kind).toBe('unexpected_response');
      expect(error.message).toBe(`RAWG answered HTTP ${status}: try again later, or enter the data by hand`);
      expect(logger.entries).toEqual([{ level: 'error', message: `RAWG: ${error.message}` }]);
    });
  });

  it('reports an unreachable API as a network error', async () => {
    const { http, logger, provider } = setup();
    http.rejectWith('error sending request for url (https://api.rawg.io/api/games?key=test)');

    const error = await failure(provider);

    expect(error.kind).toBe('network_error');
    expect(error.message).toMatch(/^RAWG could not be reached \(error sending request .*\): check the Internet connection/);
    expect(logger.entries).toEqual([{ level: 'info', message: `RAWG: ${error.message}` }]);
  });

  it('without a key, says what to enter and sends nothing', async () => {
    const { http, provider } = setup(null);

    const error = await failure(provider);

    expect(error.kind).toBe('not_configured');
    expect(error.message).toBe('No RAWG API key: create a free one on https://rawg.io/apidocs, then enter it in Settings');
    expect(http.requests).toEqual([]);
  });

  describe('keeps the key out of every message and log', () => {
    const encoded = encodeURIComponent(KEY);
    const inQuery = new URLSearchParams({ key: KEY }).toString().slice(4);

    it.each([
      ['the plugin quotes the URL', `error sending request for url (${RAWG_GAMES_URL}?key=${inQuery}&search=x)`],
      ['the plugin quotes the encoded key', `url not allowed on the configured scope: ${RAWG_GAMES_URL}?key=${encoded}`],
      ['the error holds the raw key', new Error(`failed with ${KEY}`)],
    ])('when %s', async (_case, rejection) => {
      const { http, logger, provider } = setup();
      http.rejectWith(rejection);

      const error = await failure(provider);

      for (const form of [KEY, encoded, inQuery]) {
        expect(error.message).not.toContain(form);
        expect(logger.text()).not.toContain(form);
      }
      expect(error.message).toContain('***');
    });

    it('when an answer that is not JSON repeats it: the parser would quote its start', async () => {
      const { http, logger, provider } = setup();
      http.replyText(200, `${KEY} is not valid`);

      const error = await failure(provider);

      expect(error.message).toBe('RAWG answered something that is not JSON');
      expect(logger.text()).not.toContain(KEY.slice(0, 6));
    });
  });
});
