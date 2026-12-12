/*
 * searchMetadata and searchIgdbMetadata
 * RAWG is the API of the search and the addition of games; IGDB only completes a game, when the
 * user asks for it. Each search calls one API: results are never merged.
 * The code picks a result on its own only when one candidate has exactly the typed title;
 * otherwise the interface shows the list and the user chooses.
 */

import type { z } from 'zod';
import type { GameMetadataProvider } from '../../domain/ports/GameMetadataProvider';
import { findExactMatch } from '../../domain/services/candidateMatch.service';
import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
import type { UseCaseDependencies } from '../dependencies';
import { searchByTitleSchema } from '../dto/metadata.dto';
import { parseInput } from '../dto/parseInput';

type SearchByTitleInput = z.input<typeof searchByTitleSchema>;

/**
 * Result of a search
 * @interface
 */
interface MetadataSearchResult {
  /** Every candidate, in the order of the API */
  candidates: MetadataCandidate[];
  /** The only candidate with exactly the typed title: used without asking. Null: the user chooses */
  match: MetadataCandidate | null;
}

/**
 * Builds a search on one API
 * @param provider The API to call
 */
function makeSearch(provider: GameMetadataProvider) {
  /**
   * Searches games by title
   * @param input The title
   * @returns The candidates, empty if the API knows no such game, and the one the code may pick
   * @throws {ValidationError} If the title is empty
   * @throws {ProviderError} If the API is not configured (the message says what to enter in
   *   the settings), refuses the credentials, cannot be reached or answers something unexpected
   */
  return async function search(input: SearchByTitleInput): Promise<MetadataSearchResult> {
    const { title } = parseInput(searchByTitleSchema, input);
    const candidates = await provider.search(title);
    return { candidates, match: findExactMatch(title, candidates) };
  };
}

/**
 * Builds searchMetadata: the search on RAWG, to find and add games
 * @param deps Ports
 */
function makeSearchMetadata(deps: UseCaseDependencies) {
  return makeSearch(deps.rawg);
}

/**
 * Builds searchIgdbMetadata: the search on IGDB, to complete a game by hand
 * @param deps Ports
 */
function makeSearchIgdbMetadata(deps: UseCaseDependencies) {
  return makeSearch(deps.igdb);
}

export { makeSearchIgdbMetadata, makeSearchMetadata };
export type { MetadataSearchResult, SearchByTitleInput };
