/*
 * corruptedRow
 * Turns a row that the domain refuses into an explicit error, never into a half-built object.
 */

import { ValidationError } from '../../../domain/errors/ValidationError';

/**
 * Converts a database row, reporting which row is corrupted when the conversion fails
 * @param table Table name, for the message
 * @param id Row id, for the message
 * @param convert The conversion, which throws on invalid data
 * @throws {ValidationError} If the row is refused, with the table, the id and the reason
 */
function convertRow<T>(table: string, id: string, convert: () => T): T {
  try {
    return convert();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new ValidationError(`Corrupted row ${id} in table ${table}: ${reason}`);
  }
}

export { convertRow };
