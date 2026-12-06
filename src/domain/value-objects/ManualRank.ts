/*
 * ManualRank Value Object
 * Represents the manual ranking of a game (must be ≥ 1)
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a manual rank value
 * @typedef {number & { readonly __brand: 'ManualRank' }} ManualRank
 */
type ManualRank = number & { readonly __brand: 'ManualRank' };

/**
 * Creates a new ManualRank instance
 * @param value The manual rank value (≥ 1)
 * @returns ManualRank instance
 * @throws {ValidationError} If value is less than 1
 */
function createManualRank(value: number): ManualRank {
  if (value < 1) throw new ValidationError("Manual rank must be ≥ 1");
  return value as ManualRank;
}

export { createManualRank };
export type { ManualRank };