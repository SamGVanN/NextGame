/*
 * searchMetadata and searchIgdbMetadata
 * RAWG is the API of the search and the addition of games; IGDB only completes a game, when the
 * user asks for it. Each search calls one API: results are never merged.
 */

import type { z } from 'zod';
import type { GameMetadataProvider } from '../../domain/ports/GameMetadataProvider';
import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
import type { UseCaseDependencies } from '../dependencies';
import { searchByTitleSchema } from '../dto/metadata.dto';
import { parseInput } from '../dto/parseInput';

type SearchByTitleInput = z.input<typeof searchByTitleSchema>;

/**
 * Builds a search on one API
 * @param provider The API to call
 */
function makeSearch(provider: GameMetadataProvider) {
  /**
   * Searches games by title, for the user to pick one
   * @param input The title
   * @returns The candidates, empty if the API knows no such game
   * @throws {ValidationError} If the title is empty
   * @throws {ProviderError} If the API is not configured (the message says what to enter in
   *   the settings), refuses the credentials, cannot be reached or answers something unexpected
   */
  return async function search(input: SearchByTitleInput): Promise<MetadataCandidate[]> {
    const { title } = parseInput(searchByTitleSchema, input);
    return provider.search(title);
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
export type { SearchByTitleInput };
