/*
 * ManualRank Value Object
 * Represents the manual ranking of a game (integer ≥ 1)
 */

import { MIN_MANUAL_RANK } from '../constants';
import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a manual rank value
 * @typedef {number & { readonly __brand: 'ManualRank' }} ManualRank
 */
type ManualRank = number & { readonly __brand: 'ManualRank' };

/**
 * Creates a new ManualRank instance
 * @param value The manual rank value (integer ≥ 1)
 * @returns ManualRank instance
 * @throws {ValidationError} If value is not an integer or is less than 1 (NaN and Infinity included)
 */
function createManualRank(value: number): ManualRank {
  if (!Number.isInteger(value) || value < MIN_MANUAL_RANK) {
    throw new ValidationError(`Manual rank must be an integer ≥ ${MIN_MANUAL_RANK}, got ${value}`);
  }
  return value as ManualRank;
}

export { createManualRank };
export type { ManualRank };
