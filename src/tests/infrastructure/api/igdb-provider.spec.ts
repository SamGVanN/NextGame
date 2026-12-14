/*
 * IgdbProvider tests: recorded answers served by a fake HTTP client, no network, and a simulated
 * clock for the expiry of the token. Normal result, no result, invalid answer, HTTP errors,
 * token renewal, missing credentials, and secrets kept out of every message and log.
 */

import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import type { Settings } from '../../../application/ports/SettingsRepository';
import {
  IGDB_BANNER_URL,
  IGDB_COVER_URL,
  IGDB_GAMES_URL,
  IgdbProvider,
  TOKEN_RENEWAL_MARGIN_MS,
  TWITCH_TOKEN_URL,
} from '../../../infrastructure/api/igdb/IgdbProvider';
import { FakeHttp } from '../../fakes/FakeHttp';
import { InMemorySettingsRepository } from '../../fakes/InMemorySettingsRepository';
import { MemoryLogger } from '../../fakes/MemoryLogger';
import { fixture, recordedError } from '../../helpers/fixtures';

const NOW = new Date('2026-12-12T12:00:00.000Z');
const CLIENT_ID = 'test-client-id';
const SECRET = 'test-client-secret+/=';
const SAVED_TOKEN = 'saved-access-token';
/** The token of twitch/token.json */
const NEW_TOKEN = 'fixture-access-token';
const NEW_TOKEN_LIFETIME_MS = 5011271 * 1000;

const HOUR = 3_600_000;

/** Settings with the credentials and, by default, a token valid for one more day */
function configured(overrides: Partial<Settings> = {}): Partial<Settings> {
  return {
    igdbClientId: CLIENT_ID,
    igdbClientSecret: SECRET,
    igdbToken: { accessToken: SAVED_TOKEN, expiresAt: new Date(NOW.getTime() + 24 * HOUR) },
    ...overrides,
  };
}

function setup(settings: Partial<Settings> = configured()) {
  const http = new FakeHttp();
  const logger = new MemoryLogger();
  const repository = new InMemorySettingsRepository(settings);
  const clock = { now: NOW };
  const provider = new IgdbProvider({ fetch: http.fetch, settings: repository, logger, now: () => clock.now });
  return { http, logger, settings: repository, clock, provider };
}

/** Runs a search that must fail, and returns its error */
async function failure(provider: IgdbProvider): Promise<ProviderError> {
  const error = await provider.search('Hollow Knight').catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ProviderError);
  return error as ProviderError;
}

/** Where each request went */
function targets(http: FakeHttp): string[] {
  return http.requests.map((request) => request.url);
}

describe('IgdbProvider', () => {
  it('turns a search answer into candidates', async () => {
    const { http, logger, provider } = setup();
    http.replyJson(200, fixture('igdb/search.json'));

    const candidates = await provider.search('Hollow Knight');

    expect(candidates).toEqual([
      {
        provider: 'igdb',
        externalId: 14593,
        title: 'Hollow Knight',
        metascore: null,
        coverUrl: `${IGDB_COVER_URL}/cobfzp.jpg`,
        bannerUrl: null,
        releaseDate: '2017-02-24',
        releaseState: null,
        platformNames: [
          'Xbox Series X|S',
          'PlayStation 4',
          'Linux',
          'Nintendo Switch 2',
          'PC (Microsoft Windows)',
          'PlayStation 5',
          'Mac',
          'Wii U',
          'Xbox One',
          'Nintendo Switch',
        ],
      },
      {
        provider: 'igdb',
        externalId: 365702,
        title: 'Hollow Knight',
        metascore: null,
        coverUrl: `${IGDB_COVER_URL}/cocpbl.jpg`,
        bannerUrl: null,
        releaseDate: '2023-11-13',
        releaseState: null,
        platformNames: ['PlayStation Vita'],
      },
      {
        provider: 'igdb',
        externalId: 372563,
        title: 'Hollow Knight Silksong',
        metascore: null,
        coverUrl: `${IGDB_COVER_URL}/coaob9.jpg`,
        bannerUrl: null,
        releaseDate: '2021-07-28',
        releaseState: null,
        platformNames: ['Game Boy Color'],
      },
    ]);
    expect(logger.entries).toEqual([]);
  });

  it('accepts a game without date, cover or platforms', async () => {
    const { http, provider } = setup();
    http.replyJson(200, [{ id: 124725, name: 'Hollow Knight: Voidheart Edition' }]);

    expect(await provider.search('Voidheart')).toEqual([
      {
        provider: 'igdb',
        externalId: 124725,
        title: 'Hollow Knight: Voidheart Edition',
        metascore: null,
        coverUrl: null,
        bannerUrl: null,
        releaseDate: null,
        releaseState: null,
        platformNames: [],
      },
    ]);
  });

  it('takes the banner from the first artwork, or else from the first screenshot', async () => {
    const { http, provider } = setup();
    http.replyJson(200, [
      { id: 1, name: 'Art', artworks: [{ image_id: 'ar1' }, { image_id: 'ar2' }], screenshots: [{ image_id: 'sc1' }] },
      { id: 2, name: 'Shot', artworks: [], screenshots: [{ image_id: 'sc2' }] },
      { id: 3, name: 'None', artworks: [], screenshots: [] },
    ]);

    const banners = (await provider.search('A')).map((candidate) => candidate.bannerUrl);
    expect(banners).toEqual([`${IGDB_BANNER_URL}/ar1.jpg`, `${IGDB_BANNER_URL}/sc2.jpg`, null]);
  });

  it('sends one Apicalypse search with the saved token, without redirection and with a timeout', async () => {
    const { http, settings, provider } = setup();
    http.replyJson(200, fixture('igdb/search-empty.json'));

    await provider.search('Hollow Knight');

    expect(http.requests).toHaveLength(1);
    expect(http.requests[0]).toMatchObject({
      url: IGDB_GAMES_URL,
      method: 'POST',
      headers: { 'client-id': CLIENT_ID, authorization: `Bearer ${SAVED_TOKEN}` },
      body:
        'search "Hollow Knight"; fields name, first_release_date, cover.image_id, artworks.image_id, ' +
        'screenshots.image_id, platforms.name; limit 10;',
      maxRedirections: 0,
      hasTimeout: true,
    });
    expect(settings.saves).toBe(0);
  });

  it('turns quotes and backslashes of the title into spaces, so that they cannot end the search', async () => {
    const { http, provider } = setup();
    http.replyJson(200, []);

    await provider.search('The "Best" \\ Game');

    expect(http.requests[0]!.body).toMatch(/^search "The  Best    Game"; /);
  });

  it('dates a game in UTC, before 1970 included', async () => {
    const { http, provider } = setup();
    http.replyJson(200, [{ id: 1, name: 'Spacewar!', first_release_date: -252460800 }]);

    expect((await provider.search('Spacewar'))[0]!.releaseDate).toBe('1962-01-01');
  });

  it('returns no candidate when IGDB knows no such game', async () => {
    const { http, provider } = setup();
    http.replyJson(200, fixture('igdb/search-empty.json'));

    expect(await provider.search('zzqx no such game')).toEqual([]);
  });

  describe('token', () => {
    it('without a saved token, gets one from Twitch, saves it with its expiry date, then searches', async () => {
      const { http, settings, provider } = setup(configured({ igdbToken: null }));
      http.replyJson(200, fixture('twitch/token.json')).replyJson(200, fixture('igdb/search.json'));

      expect(await provider.search('Hollow Knight')).toHaveLength(3);

      expect(targets(http)).toEqual([TWITCH_TOKEN_URL, IGDB_GAMES_URL]);
      const [tokenRequest, search] = http.requests;
      expect(tokenRequest).toMatchObject({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' } });
      expect(Object.fromEntries(new URLSearchParams(tokenRequest!.body!))).toEqual({
        client_id: CLIENT_ID,
        client_secret: SECRET,
        grant_type: 'client_credentials',
      });
      expect(search!.headers.authorization).toBe(`Bearer ${NEW_TOKEN}`);
      expect(settings.current().igdbToken).toEqual({
        accessToken: NEW_TOKEN,
        expiresAt: new Date(NOW.getTime() + NEW_TOKEN_LIFETIME_MS),
      });
    });

    it('never puts the secret in a URL', async () => {
      const { http, provider } = setup(configured({ igdbToken: null }));
      http.replyJson(200, fixture('twitch/token.json')).replyJson(200, []);

      await provider.search('Hollow Knight');

      for (const { url } of http.requests) expect(url).not.toContain('secret');
    });

    it('is renewed automatically once the clock passes its expiry, and kept before', async () => {
      const { http, settings, clock, provider } = setup(
        configured({ igdbToken: { accessToken: SAVED_TOKEN, expiresAt: new Date(NOW.getTime() + 2 * HOUR) } })
      );
      http.replyJson(200, []);
      await provider.search('Hollow Knight');
      expect(targets(http)).toEqual([IGDB_GAMES_URL]);

      clock.now = new Date(NOW.getTime() + 3 * HOUR);
      http.replyJson(200, fixture('twitch/token.json')).replyJson(200, []);
      await provider.search('Hollow Knight');

      expect(targets(http)).toEqual([IGDB_GAMES_URL, TWITCH_TOKEN_URL, IGDB_GAMES_URL]);
      expect(http.requests[2]!.headers.authorization).toBe(`Bearer ${NEW_TOKEN}`);
      expect(settings.current().igdbToken!.expiresAt).toEqual(new Date(clock.now.getTime() + NEW_TOKEN_LIFETIME_MS));
    });

    it.each([
      ['within the renewal margin', TOKEN_RENEWAL_MARGIN_MS - 1, true],
      ['exactly at the margin', TOKEN_RENEWAL_MARGIN_MS, true],
      ['just beyond the margin', TOKEN_RENEWAL_MARGIN_MS + 1, false],
    ])('is renewed when it expires %s', async (_case, remainingMs, renewed) => {
      const { http, provider } = setup(
        configured({ igdbToken: { accessToken: SAVED_TOKEN, expiresAt: new Date(NOW.getTime() + remainingMs) } })
      );
      if (renewed) http.replyJson(200, fixture('twitch/token.json'));
      http.replyJson(200, []);

      await provider.search('Hollow Knight');

      expect(targets(http)).toEqual(renewed ? [TWITCH_TOKEN_URL, IGDB_GAMES_URL] : [IGDB_GAMES_URL]);
    });

    it('is renewed once when IGDB refuses it, and the search tried once more', async () => {
      const { http, settings, provider } = setup();
      const refused = recordedError('igdb/invalid-token.json');
      http
        .replyJson(refused.status, refused.body)
        .replyJson(200, fixture('twitch/token.json'))
        .replyJson(200, fixture('igdb/search.json'));

      expect(await provider.search('Hollow Knight')).toHaveLength(3);

      expect(targets(http)).toEqual([IGDB_GAMES_URL, TWITCH_TOKEN_URL, IGDB_GAMES_URL]);
      expect(settings.current().igdbToken!.accessToken).toBe(NEW_TOKEN);
    });

    it('when IGDB refuses the new token too, says to check the credentials', async () => {
      const { http, logger, provider } = setup();
      const refused = recordedError('igdb/invalid-token.json');
      http.replyJson(refused.status, refused.body).replyJson(200, fixture('twitch/token.json')).replyJson(401, refused.body);

      const error = await failure(provider);

      expect(targets(http)).toHaveLength(3);
      expect(error.kind).toBe('invalid_credentials');
      expect(error.message).toBe('IGDB refused the access: check the Client ID and Client Secret in Settings');
      expect(logger.entries).toEqual([{ level: 'info', message: `IGDB: ${error.message}` }]);
    });

    it('a 403 of IGDB is refused credentials', async () => {
      const { http, provider } = setup();
      http.replyJson(403, {});
      expect((await failure(provider)).kind).toBe('invalid_credentials');
    });

    it.each([
      ['the recorded refusal', recordedError('twitch/invalid-secret.json')],
      ['400', { status: 400, body: { status: 400, message: 'invalid client' } }],
      ['401', { status: 401, body: {} }],
    ])('when Twitch refuses the credentials (%s), says to check them and does not search', async (_case, refused) => {
      const { http, settings, provider } = setup(configured({ igdbToken: null }));
      http.replyJson(refused.status, refused.body);

      const error = await failure(provider);

      expect(error.kind).toBe('invalid_credentials');
      expect(error.message).toBe('Twitch refused the IGDB Client ID or Client Secret: check them in Settings');
      expect(targets(http)).toEqual([TWITCH_TOKEN_URL]);
      expect(settings.saves).toBe(0);
    });

    it('a Twitch server error is an unexpected answer', async () => {
      const { http, logger, provider } = setup(configured({ igdbToken: null }));
      http.replyText(500, 'down');

      const error = await failure(provider);

      expect(error.kind).toBe('unexpected_response');
      expect(error.message).toContain('IGDB answered HTTP 500');
      expect(logger.entries[0]!.level).toBe('error');
    });

    it('a token answer in another format is refused, and nothing is saved', async () => {
      const { http, settings, provider } = setup(configured({ igdbToken: null }));
      http.replyJson(200, { access_token: 'x', expires_in: 'soon' });

      const error = await failure(provider);

      expect(error.kind).toBe('unexpected_response');
      expect(error.message).toContain('expires_in');
      expect(settings.saves).toBe(0);
    });
  });

  describe('refuses an invalid answer with an explicit error, logged, never half-filled data', () => {
    it.each([
      ['an object instead of a list', { message: 'oops' }, 'answer'],
      ['an id that is not a number', [{ id: 'x', name: 'Hollow Knight' }], '0.id'],
      ['a date that is not a timestamp', [{ id: 1, name: 'A', first_release_date: '2017-02-24' }], '0.first_release_date'],
      ['a cover without image id', [{ id: 1, name: 'A', cover: { id: 3 } }], '0.cover.image_id'],
    ])('%s', async (_case, body, path) => {
      const { http, logger, provider } = setup();
      http.replyJson(200, body);

      const error = await failure(provider);

      expect(error.kind).toBe('unexpected_response');
      expect(error.provider).toBe('igdb');
      expect(error.message).toContain(path);
      expect(logger.entries).toEqual([{ level: 'error', message: `IGDB: ${error.message}` }]);
    });

    it('a body that is not JSON', async () => {
      const { http, provider } = setup();
      http.replyText(200, 'not json');
      expect((await failure(provider)).message).toContain('IGDB answered something that is not JSON');
    });
  });

  it.each([429, 500])('an HTTP %i of IGDB is an unexpected answer', async (status) => {
    const { http, provider } = setup();
    http.replyText(status, '');

    const error = await failure(provider);

    expect(error.kind).toBe('unexpected_response');
    expect(error.message).toBe(`IGDB answered HTTP ${status}: try again later, or enter the data by hand`);
  });

  it('reports an unreachable API as a network error', async () => {
    const { http, provider } = setup();
    http.rejectWith('error sending request for url (https://api.igdb.com/v4/games)');

    const error = await failure(provider);

    expect(error.kind).toBe('network_error');
    expect(error.message).toContain('IGDB could not be reached');
  });

  it.each([
    ['no Client ID', { igdbClientId: null }],
    ['no Client Secret', { igdbClientSecret: null }],
  ])('with %s, says what to enter and sends nothing', async (_case, missing) => {
    const { http, provider } = setup(configured(missing));

    const error = await failure(provider);

    expect(error.kind).toBe('not_configured');
    expect(error.message).toBe(
      'No IGDB access: create an application on https://dev.twitch.tv/console, then enter its Client ID and Client Secret in Settings'
    );
    expect(http.requests).toEqual([]);
  });

  describe('keeps the secret and the tokens out of every message and log', () => {
    const secrets = [SECRET, encodeURIComponent(SECRET), SAVED_TOKEN, NEW_TOKEN];

    function expectNoSecret(error: ProviderError, logger: MemoryLogger) {
      for (const secret of secrets) {
        expect(error.message).not.toContain(secret);
        expect(logger.text()).not.toContain(secret);
      }
    }

    it('when the token request fails quoting the secret', async () => {
      const { http, logger, provider } = setup(configured({ igdbToken: null }));
      http.rejectWith(`error sending request: client_secret=${encodeURIComponent(SECRET)}`);

      const error = await failure(provider);

      expectNoSecret(error, logger);
      expect(error.message).toContain('***');
    });

    it('when the search fails quoting the saved token', async () => {
      const { http, logger, provider } = setup();
      http.rejectWith(new Error(`header Authorization: Bearer ${SAVED_TOKEN} refused`));

      expectNoSecret(await failure(provider), logger);
    });

    it('when the search after a renewal fails quoting the new token', async () => {
      const { http, logger, provider } = setup();
      http.replyJson(401, {}).replyJson(200, fixture('twitch/token.json')).rejectWith(`Bearer ${NEW_TOKEN}`);

      expectNoSecret(await failure(provider), logger);
    });

    it('when an answer that is not JSON repeats the token: the parser would quote its start', async () => {
      const { http, logger, provider } = setup();
      http.replyText(200, `${SAVED_TOKEN} is not valid`);

      const error = await failure(provider);

      expect(error.message).toBe('IGDB answered something that is not JSON');
      expect(logger.text()).not.toContain(SAVED_TOKEN.slice(0, 6));
    });
  });
});
