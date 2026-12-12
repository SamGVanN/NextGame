/*
 * listReferenceItems
 * The entries of one user-managed list, by display order.
 */

import type { z } from 'zod';
import type { ReferenceItem } from '../../domain/entities/ReferenceItem';
import type { UseCaseDependencies } from '../dependencies';
import { parseInput } from '../dto/parseInput';
import { listReferenceItemsSchema } from '../dto/referenceList.dto';

type ListReferenceItemsInput = z.input<typeof listReferenceItemsSchema>;

/**
 * Builds the listReferenceItems use case
 * @param deps Reference list repositories
 */
function makeListReferenceItems(deps: Pick<UseCaseDependencies, 'platforms' | 'sources' | 'genres'>) {
  /**
   * Lists the entries of a list
   * @param input The list, and whether archived entries are included
   */
  return async function listReferenceItems(input: ListReferenceItemsInput): Promise<ReferenceItem[]> {
    const { list, includeArchived } = parseInput(listReferenceItemsSchema, input);
    return deps[list].findAll({ includeArchived });
  };
}

export { makeListReferenceItems };
export type { ListReferenceItemsInput };
