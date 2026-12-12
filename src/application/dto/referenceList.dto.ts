/*
 * Reference list DTOs
 * Inputs of the use cases of the user-managed lists: platforms, sources, genres.
 * There is deliberately no deletion input.
 */

import { z } from 'zod';
import { REFERENCE_LIST_NAMES } from '../dependencies';

const listSchema = z.enum(REFERENCE_LIST_NAMES);

const listReferenceItemsSchema = z.strictObject({ list: listSchema, includeArchived: z.boolean() });

const addReferenceItemSchema = z.strictObject({ list: listSchema, label: z.string() });

const renameReferenceItemSchema = z.strictObject({ list: listSchema, id: z.string(), label: z.string() });

const referenceItemIdSchema = z.strictObject({ list: listSchema, id: z.string() });

/** Every id of the list, archived entries included, in the wanted order */
const reorderReferenceItemsSchema = z.strictObject({ list: listSchema, orderedIds: z.array(z.string()) });

export {
  addReferenceItemSchema,
  listReferenceItemsSchema,
  referenceItemIdSchema,
  renameReferenceItemSchema,
  reorderReferenceItemsSchema,
};
