/*
 * Duration Value Object
 * Represents game duration data
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing game duration data
 * @interface
 */
interface Duration {
  main?: number;            // Main story duration in minutes
  completionist?: number;   // Completionist duration in minutes
  all?: number;             // All content duration in minutes
}

/**
 * Checks one optional duration field
 * @throws {ValidationError} If the value is defined and is not a non-negative integer
 */
function assertMinutes(label: string, value: number | undefined): void {
  if (value === undefined) return;
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${label} duration must be a non-negative integer number of minutes, got ${value}`);
  }
}

/**
 * Creates a new Duration instance
 * @param value The duration object
 * @returns Duration instance
 * @throws {ValidationError} If any duration value is not a non-negative integer (NaN and Infinity included)
 */
function createDuration(value: { main?: number; completionist?: number; all?: number }): Duration {
  assertMinutes('Main', value.main);
  assertMinutes('Completionist', value.completionist);
  assertMinutes('All', value.all);
  return { ...value };
}

export { createDuration };
export type { Duration };
