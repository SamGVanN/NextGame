/*
 * RawgProvider
 * Search of games on RAWG (docs/DEVELOPMENT/api-providers.md). The key passes in the URL: it is
 * removed from every message by ApiClient.
 */

import { z } from 'zod';
import type { Logger } from '../../../application/ports/Logger';
import type { SettingsRepository } from '../../../application/ports/SettingsRepository';
import type { GameMetadataProvider } from '../../../domain/ports/GameMetadataProvider';
import { proposeReleaseState } from '../../../domain/services/releaseState.service';
import type { MetadataCandidate } from '../../../domain/types/MetadataCandidate';
import { isIsoDate } from '../../../domain/validation/formats';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { ApiClient, type HttpFetch } from '../apiClient';

const RAWG_GAMES_URL = 'https://api.rawg.io/api/games';

/** Candidates per search */
const RAWG_PAGE_SIZE = 10;

/** One game of a search answer; only the fields used are checked */
const rawgGameSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  released: z.string().refine(isIsoDate, 'not a YYYY-MM-DD date').nullish(),
  tba: z.boolean().nullish(),
  background_image: z.string().nullish(),
  metacritic: z.number().nullish(),
  platforms: z.array(z.object({ platform: z.object({ name: z.string() }) })).nullish(),
});

const rawgSearchSchema = z.object({ results: z.array(rawgGameSchema) });

type RawgGame = z.output<typeof rawgGameSchema>;

/**
 * The current day on this computer, ISO YYYY-MM-DD: a release date is a local day
 * @param date The moment, now by default
 */
function localToday(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Builds a candidate from a game of RAWG
 * @param game The game as RAWG gives it
 * @param today The current day, ISO YYYY-MM-DD: a release date still to come means TBA
 * @throws {ValidationError} If the Metascore is out of range
 */
function toCandidate(game: RawgGame, today: string): MetadataCandidate {
  const releaseDate = game.released ?? null;
  return {
    provider: 'rawg',
    externalId: game.id,
    title: game.name,
    metascore: createMetascore(game.metacritic ?? null),
    // RAWG has a landscape image only: it is the banner, never the cover
    coverUrl: null,
    bannerUrl: game.background_image ?? null,
    releaseDate,
    releaseState: proposeReleaseState({ tba: game.tba === true, releaseDate }, today),
    platformNames: (game.platforms ?? []).map(({ platform }) => platform.name),
  };
}

/**
 * RAWG, the API of the search and the addition of games
 */
class RawgProvider implements GameMetadataProvider {
  readonly id = 'rawg';
  private readonly api: ApiClient;
  private readonly settings: SettingsRepository;
  private readonly today: () => string;

  /**
   * @param deps The HTTP fetch, the settings holding the key, the logger, and the current day
   *   (ISO YYYY-MM-DD; the day of this computer by default)
   */
  constructor(deps: { fetch: HttpFetch; settings: SettingsRepository; logger: Logger; today?: () => string }) {
    this.api = new ApiClient('rawg', 'RAWG', deps.fetch, deps.logger);
    this.settings = deps.settings;
    this.today = deps.today ?? (() => localToday());
  }

  async search(title: string): Promise<MetadataCandidate[]> {
    const { rawgApiKey: key } = await this.settings.load();
    if (key === null) {
      throw this.api.fail(
        'not_configured',
        'No RAWG API key: create a free one on https://rawg.io/apidocs, then enter it in Settings',
        []
      );
    }
    const query = new URLSearchParams({ key, search: title, page_size: String(RAWG_PAGE_SIZE) });
    const response = await this.api.send(`${RAWG_GAMES_URL}?${query}`, { method: 'GET' }, [key]);
    if (response.status === 401 || response.status === 403) {
      throw this.api.fail('invalid_credentials', 'RAWG refused the API key: check it in Settings', [key]);
    }
    if (!response.ok) throw this.api.unexpectedStatus(response, [key]);
    const { results } = await this.api.readJson(response, rawgSearchSchema, [key]);
    const today = this.today();
    return this.api.convert(() => results.map((game) => toCandidate(game, today)), [key]);
  }
}

export { RAWG_GAMES_URL, RAWG_PAGE_SIZE, RawgProvider, localToday };
