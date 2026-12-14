/*
 * Reference checks
 * The platform, source and genres given to a game must exist, and must not be archived unless
 * the game already used them (domain-model.md: an archived entry is no longer offered, but stays
 * valid on the games that use it).
 */

import type { Game } from '../../domain/entities/Game';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { ReferenceListRepository } from '../../domain/ports/ReferenceListRepository';
import type { UseCaseDependencies } from '../dependencies';

/** References a game input may carry; a missing one is not checked */
interface GameReferences {
  platformId?: string | null;
  sourceId?: string | null;
  genreIds?: readonly string[];
}

/**
 * Checks one entry
 * @param repository Its list
 * @param kind Name of the list entry, for the message
 * @param id The entry id
 * @param alreadyUsed true if the game already uses it, which allows an archived entry
 */
async function assertUsable(
  repository: ReferenceListRepository,
  kind: string,
  id: string,
  alreadyUsed: boolean
): Promise<void> {
  const item = await repository.findById(id);
  if (item === null) throw new NotFoundError(`${kind} not found: ${id}`);
  if (item.archived && !alreadyUsed) {
    throw new ValidationError(
      `${kind} "${item.label}" is archived: choose another one, or unarchive it in the settings`
    );
  }
}

/**
 * Checks the references of a new or changed game
 * @param deps The reference list repositories
 * @param references The references to check
 * @param current The game before the change, or null for a new game
 * @throws {NotFoundError} If an entry does not exist
 * @throws {ValidationError} If an entry is archived and the game did not use it yet
 */
async function assertUsableReferences(
  deps: Pick<UseCaseDependencies, 'platforms' | 'sources' | 'genres'>,
  references: GameReferences,
  current: Game | null
): Promise<void> {
  const { platformId, sourceId, genreIds = [] } = references;
  if (platformId !== undefined && platformId !== null) {
    await assertUsable(deps.platforms, 'Platform', platformId, current?.platformId === platformId);
  }
  if (sourceId !== undefined && sourceId !== null) {
    await assertUsable(deps.sources, 'Source', sourceId, current?.sourceId === sourceId);
  }
  for (const genreId of genreIds) {
    await assertUsable(deps.genres, 'Genre', genreId, current?.genreIds.includes(genreId) ?? false);
  }
}

export { assertUsableReferences };
