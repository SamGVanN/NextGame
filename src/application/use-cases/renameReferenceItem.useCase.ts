/*
 * renameReferenceItem
 * Renames an entry of a user-managed list; every game that uses it shows the new label.
 */

import type { z } from 'zod';
import {
  assertUniqueLabel,
  renameReferenceItem as renamed,
  type ReferenceItem,
} from '../../domain/entities/ReferenceItem';
import type { UseCaseDependencies } from '../dependencies';
import { parseInput } from '../dto/parseInput';
import { renameReferenceItemSchema } from '../dto/referenceList.dto';
import { findReferenceItem } from '../services/findReferenceItem.service';

type RenameReferenceItemInput = z.input<typeof renameReferenceItemSchema>;

/**
 * Builds the renameReferenceItem use case
 * @param deps Reference list repositories
 */
function makeRenameReferenceItem(deps: Pick<UseCaseDependencies, 'platforms' | 'sources' | 'genres'>) {
  /**
   * Renames an entry
   * @param input The list, the entry id and the new label
   * @returns The saved entry
   * @throws {NotFoundError} If the entry does not exist in this list
   * @throws {ValidationError} If the label is empty or used by another entry of the list
   */
  return async function renameReferenceItem(input: RenameReferenceItemInput): Promise<ReferenceItem> {
    const { list, id, label } = parseInput(renameReferenceItemSchema, input);
    const repository = deps[list];
    const item = await findReferenceItem(repository, id);
    assertUniqueLabel(await repository.findAll({ includeArchived: true }), label, id);
    const updated = renamed(item, label);
    await repository.save(updated);
    return updated;
  };
}

export { makeRenameReferenceItem };
export type { RenameReferenceItemInput };
