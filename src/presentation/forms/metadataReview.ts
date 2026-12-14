/*
 * Metadata review
 * What a search result would bring to a stored game, field by field, for the user to choose which
 * filled values to replace. Display only: applyMetadata applies the rule of the domain
 * (pickEnrichment), which fills the empty fields and replaces only the ticked ones.
 */

import { METADATA_FIELDS } from '../../application/dto/metadata.dto';
import type { Game } from '../../domain/entities/Game';
import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
import { isReleaseState } from '../../domain/value-objects/ReleaseState';
import type { Dictionary } from '../i18n/Dictionary';

/** A field a search result can fill */
type MetadataField = (typeof METADATA_FIELDS)[number];

/**
 * What happens to a field: filled because it is empty, replaced only if ticked, or unchanged
 * because the value is the same
 */
type RowKind = 'fill' | 'replace' | 'same';

/**
 * One field of the review
 * @interface
 */
interface MetadataRow {
  field: MetadataField;
  /** The stored value as shown, null if the field is empty */
  current: string | null;
  proposed: string;
  kind: RowKind;
}

/**
 * The values a result proposes, as stored on a game. A value the API does not know is left out:
 * an API never empties a field.
 */
function proposals(candidate: MetadataCandidate): Partial<Record<MetadataField, string | number>> {
  const externalId = candidate.provider === 'rawg' ? 'rawgId' : 'igdbId';
  return {
    ...(candidate.metascore !== null && { metascore: candidate.metascore }),
    ...(candidate.coverUrl !== null && { coverUrl: candidate.coverUrl }),
    ...(candidate.bannerUrl !== null && { bannerUrl: candidate.bannerUrl }),
    ...(candidate.releaseDate !== null && { releaseDate: candidate.releaseDate }),
    ...(candidate.releaseState !== null && { releaseState: candidate.releaseState }),
    [externalId]: candidate.externalId,
  };
}

/**
 * A value of a field as the user reads it
 */
function shown(field: MetadataField, value: string | number, t: Dictionary): string {
  if (field === 'releaseState' && typeof value === 'string' && isReleaseState(value)) return t.releaseState[value];
  return String(value);
}

/**
 * The fields a result would change on a game, in the order of the sheet
 * @param game The stored game
 * @param candidate The result the user chose
 * @param t The dictionary of the interface
 */
function metadataRows(game: Game, candidate: MetadataCandidate, t: Dictionary): MetadataRow[] {
  const proposed = proposals(candidate);
  // METADATA_FIELDS follows the order of the sheet
  return METADATA_FIELDS.flatMap((field) => {
    const value = proposed[field];
    if (value === undefined) return [];
    const current = game[field];
    const kind: RowKind = current === null ? 'fill' : current === value ? 'same' : 'replace';
    return [{ field, current: current === null ? null : shown(field, current, t), proposed: shown(field, value, t), kind }];
  });
}

export { metadataRows };
export type { MetadataField, MetadataRow, RowKind };
