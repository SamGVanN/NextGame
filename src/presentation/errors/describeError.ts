/*
 * describeError
 * Turns the error of a use case into what the user reads: what happened and what to do, from the
 * dictionary, plus the original message as details. Use case messages are technical and in
 * English; they are shown, never hidden.
 */

import { ProviderError } from '../../application/errors/ProviderError';
import { UpdateError } from '../../application/errors/UpdateError';
import { DuplicateGameError } from '../../domain/errors/DuplicateGameError';
import { NotFoundError } from '../../domain/errors/NotFoundError';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { Dictionary, ErrorText } from '../i18n/Dictionary';

/**
 * Where an error shown to the user is logged: error for a failure the user cannot solve, info
 * for an expected one the message tells what to do about, null when its source already logged it
 */
type LogLevel = 'error' | 'info' | null;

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
   * Where the error must be logged here. A ProviderError is not: the provider has already logged
   * it, at the level its kind deserves.
   */
  log: LogLevel;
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
 * @param refusal What to say when the action refuses a file the user chose (ValidationError):
 *   an expected failure, with what to do, logged as info. Without it, a ValidationError may come
 *   from a bug or damaged data, and is logged as error.
 */
function describeError(error: unknown, t: Dictionary, refusal?: ErrorText): DescribedError {
  const detail = originalMessage(error);
  if (error instanceof ProviderError) {
    return { ...t.errors.provider[error.kind](t.providers[error.provider]), detail, log: null };
  }
  // Expected: the message names the game already there and what to do
  if (error instanceof DuplicateGameError) {
    return { ...t.errors.duplicateGame(error.existingTitle, error.by), detail, log: 'info' };
  }
  if (error instanceof ValidationError) {
    return refusal === undefined
      ? { ...t.errors.validation, detail, log: 'error' }
      : { ...refusal, detail, log: 'info' };
  }
  if (error instanceof NotFoundError) return { ...t.errors.notFound, detail, log: 'error' };
  // Expected (no network...), with what to do; a refused signature is not: it is logged as error
  if (error instanceof UpdateError) {
    if (error.refused) return { ...t.errors.update.refused, detail, log: 'error' };
    return { ...t.errors.update[error.stage], detail, log: 'info' };
  }
  return { ...t.errors.unexpected, detail, log: 'error' };
}

export { describeError };
export type { DescribedError, LogLevel };
