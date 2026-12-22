/*
 * Enrichment rules
 * What an API result may change on a game (domain-model.md, « Règles d'enrichissement des
 * métadonnées »): an empty field is filled, a filled field is replaced only if the user ticked it,
 * and an API never empties a field.
 */

import type { Game } from '../entities/Game';
import type { GameMetadata, MetadataProviderId } from '../types/GameMetadata';

/** Fields of a game that an API result may fill. Durations are entered by hand (no API). */
const ENRICHABLE_FIELDS = ['metascore', 'coverUrl', 'bannerUrl', 'releaseDate', 'releaseState', 'rawgId', 'igdbId'] as const;

type EnrichableField = (typeof ENRICHABLE_FIELDS)[number];

/** Values an API result proposes, field by field; null means the API does not know */
type EnrichmentProposal = { [Field in EnrichableField]?: Game[Field] | null };

/** Fields to change on a game, with their new value */
type EnrichmentChanges = Partial<Pick<Game, EnrichableField>>;

/**
 * The values a metadata result proposes. The title is left out: it is never applied.
 * @param metadata The result the user chose
 */
function proposeMetadata(metadata: GameMetadata): EnrichmentProposal {
  return {
    metascore: metadata.metascore,
    coverUrl: metadata.coverUrl,
    bannerUrl: metadata.bannerUrl,
    releaseDate: metadata.releaseDate,
    releaseState: metadata.releaseState,
    [metadata.provider === 'rawg' ? 'rawgId' : 'igdbId']: metadata.externalId,
  };
}

/**
 * The changes to make to a game: proposed values for its empty fields, and for the filled fields
 * the user ticked. A proposed null never empties a field; a value equal to the current one is
 * not a change.
 * @param game The game to enrich
 * @param proposal The values found by the API
 * @param replace The filled fields the user agreed to replace
 * @returns The fields to change and their new value, possibly none
 */
function pickEnrichment(
  game: Game,
  proposal: EnrichmentProposal,
  replace: readonly EnrichableField[]
): EnrichmentChanges {
  const changes: Record<string, unknown> = {};
  for (const field of ENRICHABLE_FIELDS) {
    const value = proposal[field];
    if (value === null || value === undefined || value === game[field]) continue;
    if (game[field] === null || replace.includes(field)) changes[field] = value;
  }
  return changes as EnrichmentChanges;
}

/**
 * The fields each API can fill. RAWG has no portrait image; IGDB has no Metascore. The release
 * state is left out: it is never empty, so an automatic filling never changes it.
 */
const FILLABLE_FIELDS = {
  rawg: ['metascore', 'bannerUrl', 'releaseDate', 'rawgId'],
  igdb: ['coverUrl', 'bannerUrl', 'releaseDate', 'igdbId'],
} as const satisfies Record<MetadataProviderId, readonly EnrichableField[]>;

/**
 * Tells whether an API may still bring something to a game: one of the fields it fills is empty.
 * A game without any is not searched by the filling of missing metadata.
 * @param game The game
 * @param provider The API
 */
function hasFieldToFill(game: Game, provider: MetadataProviderId): boolean {
  return FILLABLE_FIELDS[provider].some((field) => game[field] === null);
}

export { ENRICHABLE_FIELDS, FILLABLE_FIELDS, hasFieldToFill, pickEnrichment, proposeMetadata };
export type { EnrichableField, EnrichmentChanges, EnrichmentProposal };
