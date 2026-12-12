/*
 * parseInput
 * Validates the input of a use case with its Zod schema and turns a failure into a domain
 * ValidationError, the only validation error the rest of the app has to know.
 */

import type { z } from 'zod';
import { ValidationError } from '../../domain/errors/ValidationError';

/**
 * Validates an input against a schema
 * @param schema The Zod schema of the input
 * @param input The input received from the interface
 * @returns The validated input
 * @throws {ValidationError} Listing each invalid field and the reason
 */
function parseInput<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const details = result.error.issues.map((issue) =>
    issue.path.length === 0 ? issue.message : `${issue.path.map(String).join('.')}: ${issue.message}`
  );
  throw new ValidationError(details.join('; '));
}

export { parseInput };
