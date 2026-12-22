/*
 * Candidate match
 * When the code may pick a search result without asking the user (domain-model.md, « Règles
 * d'enrichissement des métadonnées »): only when exactly one candidate has the very title typed,
 * ignoring case, accents and punctuation. Otherwise the user chooses from the list.
 */

import type { MetadataProviderId } from '../types/GameMetadata';

/**
 * A title reduced to what tells games apart: lower case, no accents, punctuation as spaces
 * @param title A title
 */
function comparableTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('fr')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * The candidate the code may pick on its own
 * @param title The title typed by the user
 * @param candidates The search results
 * @returns The only candidate whose title is the typed one, or null if there is none or several
 */
function findExactMatch<Candidate extends { title: string }>(
  title: string,
  candidates: readonly Candidate[]
): Candidate | null {
  const wanted = comparableTitle(title);
  if (wanted === '') return null;
  const matches = candidates.filter((candidate) => comparableTitle(candidate.title) === wanted);
  return matches.length === 1 ? matches[0]! : null;
}

/**
 * What findCandidateForGame needs to know about a game
 * @interface
 */
interface GameToMatch {
  title: string;
  releaseDate: string | null;
  rawgId: number | null;
  igdbId: number | null;
}

/**
 * The candidate the filling of missing metadata may apply to a game without asking
 * (domain-model.md, « Remplissage en masse »). In order:
 * - the game already has its id on this API: the candidate with this id, or none;
 * - the only candidate with exactly its title (findExactMatch);
 * - several candidates with exactly its title, and the game has a release date: the only one of
 *   them released the same year.
 * @param game The game to complete
 * @param provider The API searched
 * @param candidates The results of the search of its title on this API
 * @returns The candidate to apply, or null if the user must choose (or there is nothing to choose)
 */
function findCandidateForGame<Candidate extends { title: string; externalId: number; releaseDate: string | null }>(
  game: GameToMatch,
  provider: MetadataProviderId,
  candidates: readonly Candidate[]
): Candidate | null {
  const knownId = provider === 'rawg' ? game.rawgId : game.igdbId;
  if (knownId !== null) return candidates.find((candidate) => candidate.externalId === knownId) ?? null;
  const exact = findExactMatch(game.title, candidates);
  if (exact !== null || game.releaseDate === null) return exact;
  const wanted = comparableTitle(game.title);
  const year = game.releaseDate.slice(0, 4);
  const sameYear = candidates.filter(
    (candidate) => comparableTitle(candidate.title) === wanted && candidate.releaseDate?.slice(0, 4) === year
  );
  return sameYear.length === 1 ? sameYear[0]! : null;
}

export { comparableTitle, findCandidateForGame, findExactMatch };
export type { GameToMatch };
