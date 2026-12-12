/*
 * ReferenceItem Entity
 * An entry of a user-managed list: platforms, sources or genres.
 * Entries are archived, never deleted: no function here removes one.
 */

import { MIN_SORT_ORDER } from '../constants';
import { ValidationError } from '../errors/ValidationError';
import { isUuidV4 } from '../validation/formats';

/**
 * An entry of a platform, source or genre list
 * @interface
 */
interface ReferenceItem {
  id: string;        // UUID v4
  label: string;     // Trimmed, non-empty, unique in its list
  archived: boolean; // Archived entries stay valid on games but are no longer offered
  sortOrder: number; // Integer ≥ 0, display order
}

/**
 * Checks and trims a label
 * @throws {ValidationError} If the label is empty once trimmed
 */
function validateLabel(label: string): string {
  const trimmed = label.trim();
  if (trimmed === '') throw new ValidationError('Label is required');
  return trimmed;
}

/**
 * Creates a ReferenceItem. Uniqueness in the list is checked separately with assertUniqueLabel().
 * @param params Item parameters; `archived` defaults to false
 * @returns ReferenceItem instance
 * @throws {ValidationError} If the id is not a UUID v4, the label is empty or the sort order is invalid
 */
function createReferenceItem(params: {
  id: string;
  label: string;
  archived?: boolean;
  sortOrder: number;
}): ReferenceItem {
  if (!isUuidV4(params.id)) throw new ValidationError(`Id must be a UUID v4, got ${params.id}`);
  const label = validateLabel(params.label);
  if (!Number.isInteger(params.sortOrder) || params.sortOrder < MIN_SORT_ORDER) {
    throw new ValidationError(`Sort order must be an integer ≥ ${MIN_SORT_ORDER}, got ${params.sortOrder}`);
  }
  return { id: params.id, label, archived: params.archived ?? false, sortOrder: params.sortOrder };
}

/**
 * Returns a renamed copy of an item. Uniqueness in the list is checked separately with assertUniqueLabel().
 * @param item The item to rename
 * @param label The new label
 * @throws {ValidationError} If the label is empty once trimmed
 */
function renameReferenceItem(item: ReferenceItem, label: string): ReferenceItem {
  return { ...item, label: validateLabel(label) };
}

/**
 * Returns an archived copy of an item: no longer offered for new choices, still valid on games
 * @param item The item to archive
 */
function archiveReferenceItem(item: ReferenceItem): ReferenceItem {
  return { ...item, archived: true };
}

/**
 * Returns an unarchived copy of an item
 * @param item The item to unarchive
 */
function unarchiveReferenceItem(item: ReferenceItem): ReferenceItem {
  return { ...item, archived: false };
}

/**
 * Checks that a label is not already used in a list, archived entries included.
 * Case is ignored but accents are not: "pc" matches "PC", "Medieval" does not match "Médiéval".
 * @param items Every item of the list
 * @param label The label to check
 * @param exceptId Id of the item being renamed, which may keep its own label
 * @throws {ValidationError} If another item of the list already has this label
 */
function assertUniqueLabel(items: readonly ReferenceItem[], label: string, exceptId?: string): void {
  const wanted = label.trim();
  const duplicate = items.find(
    (item) => item.id !== exceptId && item.label.localeCompare(wanted, 'fr', { sensitivity: 'accent' }) === 0
  );
  if (duplicate !== undefined) {
    throw new ValidationError(`Label already used in this list: ${duplicate.label}`);
  }
}

export {
  archiveReferenceItem,
  assertUniqueLabel,
  createReferenceItem,
  renameReferenceItem,
  unarchiveReferenceItem,
};
export type { ReferenceItem };
