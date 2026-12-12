/*
 * addReferenceItem
 * Adds an entry at the end of a user-managed list.
 */

import type { z } from 'zod';
import { MIN_SORT_ORDER } from '../../domain/constants';
import { assertUniqueLabel, createReferenceItem, type ReferenceItem } from '../../domain/entities/ReferenceItem';
import type { UseCaseDependencies } from '../dependencies';
import { parseInput } from '../dto/parseInput';
import { addReferenceItemSchema } from '../dto/referenceList.dto';

type AddReferenceItemInput = z.input<typeof addReferenceItemSchema>;

/**
 * Builds the addReferenceItem use case
 * @param deps Reference list repositories and id generator
 */
function makeAddReferenceItem(deps: UseCaseDependencies) {
  /**
   * Adds an entry
   * @param input The list and the label
   * @returns The saved entry
   * @throws {ValidationError} If the label is empty or already used in the list, archived entries included
   */
  return async function addReferenceItem(input: AddReferenceItemInput): Promise<ReferenceItem> {
    const { list, label } = parseInput(addReferenceItemSchema, input);
    const repository = deps[list];
    const items = await repository.findAll({ includeArchived: true });
    // The domain rule, not only the database index: COLLATE NOCASE ignores the case of ASCII only
    assertUniqueLabel(items, label);
    const sortOrder = items.reduce((next, item) => Math.max(next, item.sortOrder + 1), MIN_SORT_ORDER);
    const item = createReferenceItem({ id: deps.newId(), label, sortOrder });
    await repository.save(item);
    return item;
  };
}

export { makeAddReferenceItem };
export type { AddReferenceItemInput };
