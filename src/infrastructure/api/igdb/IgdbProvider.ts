/*
 * IgdbProvider
 * Search of games on IGDB, to complete a game by hand (docs/DEVELOPMENT/api-providers.md).
 * IGDB needs a token obtained from Twitch with the user's Client ID and Client Secret: it is kept
 * in the settings with its expiry date, renewed shortly before it expires, and renewed once more
 * if IGDB refuses it anyway (401).
 */

import { z } from 'zod';
import type { Logger } from '../../../application/ports/Logger';
import type { Settings, SettingsRepository } from '../../../application/ports/SettingsRepository';
import type { GameMetadataProvider } from '../../../domain/ports/GameMetadataProvider';
import type { MetadataCandidate } from '../../../domain/types/MetadataCandidate';
import { ApiClient, type HttpFetch } from '../apiClient';

const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
const IGDB_GAMES_URL = 'https://api.igdb.com/v4/games';
const IGDB_COVER_URL = 'https://images.igdb.com/igdb/image/upload/t_cover_big';
const IGDB_BANNER_URL = 'https://images.igdb.com/igdb/image/upload/t_screenshot_big';

/** Candidates per search */
const IGDB_LIMIT = 10;

/** A token is renewed when it expires within this time */
const TOKEN_RENEWAL_MARGIN_MS = 60_000;

const twitchTokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(), // Seconds
});

/** One game of a search answer; only the fields asked for are checked */
const igdbGameSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  first_release_date: z.number().int().optional(), // Unix time, in seconds
  cover: z.object({ image_id: z.string().min(1) }).optional(),
  artworks: z.array(z.object({ image_id: z.string().min(1) })).optional(),
  screenshots: z.array(z.object({ image_id: z.string().min(1) })).optional(),
  platforms: z.array(z.object({ name: z.string() })).optional(),
});

const igdbSearchSchema = z.array(igdbGameSchema);

type IgdbGame = z.output<typeof igdbGameSchema>;

/** The banner of a game: its first artwork, or else its first screenshot */
function bannerUrl(game: IgdbGame): string | null {
  const image = game.artworks?.[0] ?? game.screenshots?.[0];
  return image === undefined ? null : `${IGDB_BANNER_URL}/${image.image_id}.jpg`;
}

/** Builds a candidate from a game of IGDB. IGDB has no Metascore. */
function toCandidate(game: IgdbGame): MetadataCandidate {
  return {
    provider: 'igdb',
    externalId: game.id,
    title: game.name,
    metascore: null,
    coverUrl: game.cover === undefined ? null : `${IGDB_COVER_URL}/${game.cover.image_id}.jpg`,
    bannerUrl: bannerUrl(game),
    releaseDate:
      game.first_release_date === undefined ? null : new Date(game.first_release_date * 1000).toISOString().slice(0, 10),
    releaseState: null,
    platformNames: (game.platforms ?? []).map(({ name }) => name),
  };
}

/**
 * The search request, in the Apicalypse syntax of IGDB. Quotes and backslashes would end the
 * searched string: they become spaces.
 */
function searchQuery(title: string): string {
  const searched = title.replace(/["\\]/g, ' ');
  return `search "${searched}"; fields name, first_release_date, cover.image_id, artworks.image_id, screenshots.image_id, platforms.name; limit ${IGDB_LIMIT};`;
}

/** Client credentials of a configured IGDB access */
type Credentials = { clientId: string; clientSecret: string };

/**
 * IGDB, the API that completes a game on demand
 */
class IgdbProvider implements GameMetadataProvider {
  readonly id = 'igdb';
  private readonly api: ApiClient;
  private readonly settings: SettingsRepository;
  private readonly now: () => Date;

  /**
   * @param deps The HTTP fetch, the settings holding the credentials and the token, the logger,
   *   and the clock that tells whether the token has expired
   */
  constructor(deps: { fetch: HttpFetch; settings: SettingsRepository; logger: Logger; now: () => Date }) {
    this.api = new ApiClient('igdb', 'IGDB', deps.fetch, deps.logger);
    this.settings = deps.settings;
    this.now = deps.now;
  }

  async search(title: string): Promise<MetadataCandidate[]> {
    const settings = await this.settings.load();
    const { igdbClientId: clientId, igdbClientSecret: clientSecret } = settings;
    if (clientId === null || clientSecret === null) {
      throw this.api.fail(
        'not_configured',
        'No IGDB access: create an application on https://dev.twitch.tv/console, then enter its Client ID and Client Secret in Settings',
        []
      );
    }
    const credentials = { clientId, clientSecret };
    let token = this.validToken(settings) ?? (await this.renewToken(settings, credentials));
    let response = await this.query(title, clientId, token, clientSecret);
    if (response.status === 401) {
      // Revoked or expired earlier than announced: one new token, one more try
      token = await this.renewToken(settings, credentials);
      response = await this.query(title, clientId, token, clientSecret);
    }
    const secrets = [clientSecret, token];
    if (response.status === 401 || response.status === 403) {
      throw this.api.fail(
        'invalid_credentials',
        'IGDB refused the access: check the Client ID and Client Secret in Settings',
        secrets
      );
    }
    if (!response.ok) throw this.api.unexpectedStatus(response, secrets);
    const games = await this.api.readJson(response, igdbSearchSchema, secrets);
    return this.api.convert(() => games.map(toCandidate), secrets);
  }

  /**
   * The saved token if it does not expire within the renewal margin, else null
   */
  private validToken(settings: Settings): string | null {
    const token = settings.igdbToken;
    if (token === null) return null;
    return token.expiresAt.getTime() - TOKEN_RENEWAL_MARGIN_MS > this.now().getTime() ? token.accessToken : null;
  }

  /**
   * Gets a new token from Twitch and saves it with its expiry date. The secret goes in the body,
   * never in the URL.
   * @throws {ProviderError} invalid_credentials if Twitch refuses the Client ID or Client Secret
   */
  private async renewToken(settings: Settings, { clientId, clientSecret }: Credentials): Promise<string> {
    const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' });
    const response = await this.api.send(
      TWITCH_TOKEN_URL,
      { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() },
      [clientSecret]
    );
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw this.api.fail(
        'invalid_credentials',
        'Twitch refused the IGDB Client ID or Client Secret: check them in Settings',
        [clientSecret]
      );
    }
    if (!response.ok) throw this.api.unexpectedStatus(response, [clientSecret]);
    const token = await this.api.readJson(response, twitchTokenSchema, [clientSecret]);
    const expiresAt = new Date(this.now().getTime() + token.expires_in * 1000);
    await this.settings.save({ ...settings, igdbToken: { accessToken: token.access_token, expiresAt } });
    return token.access_token;
  }

  /** Sends the search to IGDB */
  private query(title: string, clientId: string, token: string, clientSecret: string): Promise<Response> {
    return this.api.send(
      IGDB_GAMES_URL,
      {
        method: 'POST',
        headers: { 'Client-ID': clientId, Authorization: `Bearer ${token}`, 'Content-Type': 'text/plain' },
        body: searchQuery(title),
      },
      [clientSecret, token]
    );
  }
}

export { IGDB_BANNER_URL, IGDB_COVER_URL, IGDB_GAMES_URL, IgdbProvider, TOKEN_RENEWAL_MARGIN_MS, TWITCH_TOKEN_URL };
