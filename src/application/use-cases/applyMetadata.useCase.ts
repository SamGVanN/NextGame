/*
 * applyMetadata
 * Applies the candidate the user chose to a game: its empty fields are filled, a filled field is
 * replaced only if the user ticked it. No API is called: the candidate carries its metadata.
 */

import type { z } from 'zod';
import { createGame, type Game } from '../../domain/entities/Game';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import { assertNotInLibrary } from '../../domain/services/duplicateGame.service';
import { pickEnrichment, proposeMetadata } from '../../domain/services/enrichment.service';
import { createMetascore } from '../../domain/value-objects/Metascore';
import type { UseCaseDependencies } from '../dependencies';
import { applyMetadataSchema } from '../dto/metadata.dto';
import { parseInput } from '../dto/parseInput';

type ApplyMetadataInput = z.input<typeof applyMetadataSchema>;

/**
 * Builds the applyMetadata use case
 * @param deps Ports and clock
 */
function makeApplyMetadata(deps: UseCaseDependencies) {
  /**
   * Fills a game with the metadata of a candidate
   * @param input The game id, the candidate returned by a search, and the filled fields to replace
   * @returns The game, saved only if a field changed
   * @throws {NotFoundError} If the game does not exist
   * @throws {DuplicateGameError} If the RAWG or IGDB id of the candidate is the one of another game
   * @throws {ValidationError} If the input is malformed or a value breaks a rule of the domain
   *   (Metascore out of range, impossible date, external id below 1)
   */
  return async function applyMetadata(input: ApplyMetadataInput): Promise<Game> {
    const { gameId, candidate, replace } = parseInput(applyMetadataSchema, input);
    const game = await deps.games.findById(gameId);
    if (game === null) throw new NotFoundError(`Game not found: ${gameId}`);
    const proposal = proposeMetadata({ ...candidate, metascore: createMetascore(candidate.metascore) });
    const changes = pickEnrichment(game, proposal, replace);
    if (Object.keys(changes).length === 0) return game;
    // The id of the candidate must not be the one of another game: it would be the same game
    if (changes.rawgId !== undefined || changes.igdbId !== undefined) {
      assertNotInLibrary(await deps.games.findAll(), { rawgId: changes.rawgId, igdbId: changes.igdbId }, game.id);
    }
    // Rebuilt through createGame() so that every rule is checked again on the result
    const updated = createGame({ ...game, ...changes, updatedAt: deps.now() });
    await deps.games.save(updated);
    return updated;
  };
}

export { makeApplyMetadata };
export type { ApplyMetadataInput };
