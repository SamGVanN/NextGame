/*
 * PersonalRating Value Object
 * The player's own rating of a game: 0 to 10, by half points
 */

import { MAX_PERSONAL_RATING, MIN_PERSONAL_RATING, PERSONAL_RATING_STEP } from '../constants';
import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a personal rating
 * @typedef {number & { readonly __brand: 'PersonalRating' }} PersonalRating
 */
type PersonalRating = number & { readonly __brand: 'PersonalRating' };

/**
 * Creates a new PersonalRating instance
 * @param value The rating (0 to 10, multiple of 0.5) or null
 * @returns PersonalRating instance or null
 * @throws {ValidationError} If the value is out of range or not a multiple of 0.5 (NaN and Infinity included)
 */
function createPersonalRating(value: number | null): PersonalRating | null {
  if (value === null) return null;
  // Dividing by the step gives an integer exactly for multiples of 0.5 (binary-exact values)
  if (
    !Number.isInteger(value / PERSONAL_RATING_STEP) ||
    value < MIN_PERSONAL_RATING ||
    value > MAX_PERSONAL_RATING
  ) {
    throw new ValidationError(
      `Rating must be between ${MIN_PERSONAL_RATING} and ${MAX_PERSONAL_RATING} by steps of ` +
        `${PERSONAL_RATING_STEP}, got ${value}`
    );
  }
  return value as PersonalRating;
}

export { createPersonalRating };
export type { PersonalRating };
