/*
 * findReferenceItem
 * Reads an entry of a list, or raises the NotFoundError the use cases report.
 */

import type { ReferenceItem } from '../../domain/entities/ReferenceItem';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import type { ReferenceListRepository } from '../../domain/ports/ReferenceListRepository';

/**
 * Finds an entry, archived or not
 * @param repository The list
 * @param id The entry id
 * @throws {NotFoundError} If the list has no such entry
 */
async function findReferenceItem(repository: ReferenceListRepository, id: string): Promise<ReferenceItem> {
  const item = await repository.findById(id);
  if (item === null) throw new NotFoundError(`List entry not found: ${id}`);
  return item;
}

export { findReferenceItem };
