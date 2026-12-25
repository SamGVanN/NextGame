/*
 * Release state proposed by an API
 * What an API says about the release of a game, turned into a ReleaseState (domain-model.md,
 * « Règles d'enrichissement des métadonnées »). Early Access and demo cannot be told from a date:
 * they are never proposed.
 */

import type { ReleaseState } from '../value-objects/ReleaseState';

/**
 * The release state an API proposes for a game: TBA when it says so or when the release date is
 * still to come, released when the date is past
 * @param found What the API says: announced without date (tba), and its release date (ISO YYYY-MM-DD)
 * @param today The current day, ISO YYYY-MM-DD
 * @returns The proposed state, or null when the API says nothing about the release
 */
function proposeReleaseState(found: { tba: boolean; releaseDate: string | null }, today: string): ReleaseState | null {
  if (found.tba) return 'tba';
  if (found.releaseDate === null) return null;
  // ISO dates compare as strings
  return found.releaseDate > today ? 'tba' : 'released';
}

export { proposeReleaseState };
