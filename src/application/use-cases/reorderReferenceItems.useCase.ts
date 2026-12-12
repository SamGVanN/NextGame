/*
 * reorderReferenceItems
 * Sets the display order of a user-managed list, saved atomically.
 */

import type { z } from 'zod';
import type { ReferenceItem } from '../../domain/entities/ReferenceItem';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { UseCaseDependencies } from '../dependencies';
import { parseInput } from '../dto/parseInput';
import { reorderReferenceItemsSchema } from '../dto/referenceList.dto';

type ReorderReferenceItemsInput = z.input<typeof reorderReferenceItemsSchema>;

/**
 * Builds the reorderReferenceItems use case
 * @param deps Reference list repositories
 */
function makeReorderReferenceItems(deps: Pick<UseCaseDependencies, 'platforms' | 'sources' | 'genres'>) {
  /**
   * Reorders a list: each entry gets its position as sort order (0-based)
   * @param input The list and every id of it, archived entries included, in the wanted order
   * @returns The entries in their new order
   * @throws {NotFoundError} If an id is not an entry of this list
   * @throws {ValidationError} If an id appears twice or an entry of the list is missing
   */
  return async function reorderReferenceItems(input: ReorderReferenceItemsInput): Promise<ReferenceItem[]> {
    const { list, orderedIds } = parseInput(reorderReferenceItemsSchema, input);
    const repository = deps[list];
    const items = new Map((await repository.findAll({ includeArchived: true })).map((item) => [item.id, item]));
    if (new Set(orderedIds).size !== orderedIds.length) {
      throw new ValidationError('An entry appears twice in the new order');
    }
    const reordered = orderedIds.map((id, sortOrder) => {
      const item = items.get(id);
      if (item === undefined) throw new NotFoundError(`List entry not found: ${id}`);
      return item.sortOrder === sortOrder ? item : { ...item, sortOrder };
    });
    // No duplicate and no unknown id: a shorter list means a missing entry
    if (reordered.length !== items.size) {
      throw new ValidationError('The new order must list every entry of the list, archived ones included');
    }
    await repository.saveAll(reordered.filter((item) => item !== items.get(item.id)));
    return reordered;
  };
}

export { makeReorderReferenceItems };
export type { ReorderReferenceItemsInput };
