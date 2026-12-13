/*
 * describeError
 * Turns the error of a use case into what the user reads: what happened and what to do, from the
 * dictionary, plus the original message as details. Use case messages are technical and in
 * English; they are shown, never hidden.
 */

import { ProviderError } from '../../application/errors/ProviderError';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { Dictionary } from '../i18n/Dictionary';

/**
 * An error as the interface shows it
 * @interface
 */
interface DescribedError {
  message: string;
  action: string;
  /** The original message of the error, empty if there is none */
  detail: string;
  /**
   * True if the error must be written to the log here. A ProviderError is not: the provider has
   * already logged it, at the level its kind deserves.
   */
  log: boolean;
}

/**
 * The original message of an error, whatever was thrown
 */
function originalMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return error === undefined || error === null ? '' : String(error);
}

/**
 * Describes an error for the user
 * @param error What a use case threw
 * @param t The dictionary of the interface
 */
function describeError(error: unknown, t: Dictionary): DescribedError {
  const detail = originalMessage(error);
  if (error instanceof ProviderError) {
    return { ...t.errors.provider[error.kind](t.providers[error.provider]), detail, log: false };
  }
  if (error instanceof ValidationError) return { ...t.errors.validation, detail, log: true };
  if (error instanceof NotFoundError) return { ...t.errors.notFound, detail, log: true };
  return { ...t.errors.unexpected, detail, log: true };
}

export { describeError };
export type { DescribedError };
