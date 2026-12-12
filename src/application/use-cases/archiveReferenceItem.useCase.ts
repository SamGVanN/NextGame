/*
 * archiveReferenceItem and unarchiveReferenceItem
 * An archived entry is no longer offered for a new choice but stays valid on the games that use
 * it. Entries are never deleted: archiving is the only way to retire one.
 */

import type { z } from 'zod';
import {
  archiveReferenceItem as archived,
  unarchiveReferenceItem as unarchived,
  type ReferenceItem,
} from '../../domain/entities/ReferenceItem';
import type { UseCaseDependencies } from '../dependencies';
import { parseInput } from '../dto/parseInput';
import { referenceItemIdSchema } from '../dto/referenceList.dto';
import { findReferenceItem } from '../services/findReferenceItem.service';

type ReferenceItemIdInput = z.input<typeof referenceItemIdSchema>;

/**
 * Builds a use case that changes the archived flag of an entry
 * @param deps Reference list repositories
 * @param change The domain function that returns the changed entry
 */
function makeArchiveChange(
  deps: Pick<UseCaseDependencies, 'platforms' | 'sources' | 'genres'>,
  change: (item: ReferenceItem) => ReferenceItem
) {
  return async (input: ReferenceItemIdInput): Promise<ReferenceItem> => {
    const { list, id } = parseInput(referenceItemIdSchema, input);
    const repository = deps[list];
    const updated = change(await findReferenceItem(repository, id));
    await repository.save(updated);
    return updated;
  };
}

/**
 * Builds the archiveReferenceItem use case: (input: list and entry id) → the saved entry
 * @param deps Reference list repositories
 * @throws {NotFoundError} (from the use case) If the entry does not exist in this list
 */
function makeArchiveReferenceItem(deps: Pick<UseCaseDependencies, 'platforms' | 'sources' | 'genres'>) {
  return makeArchiveChange(deps, archived);
}

/**
 * Builds the unarchiveReferenceItem use case: (input: list and entry id) → the saved entry
 * @param deps Reference list repositories
 * @throws {NotFoundError} (from the use case) If the entry does not exist in this list
 */
function makeUnarchiveReferenceItem(deps: Pick<UseCaseDependencies, 'platforms' | 'sources' | 'genres'>) {
  return makeArchiveChange(deps, unarchived);
}

export { makeArchiveReferenceItem, makeUnarchiveReferenceItem };
export type { ReferenceItemIdInput };
