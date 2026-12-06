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
 * Creates a new Duration instance
 * @param value The duration object
 * @returns Duration instance
 * @throws {ValidationError} If any duration value is negative
 */
function createDuration(value: { main?: number; completionist?: number; all?: number }): Duration {
  if (value.main !== undefined && value.main < 0) throw new ValidationError("Main duration cannot be negative");
  if (value.completionist !== undefined && value.completionist < 0) throw new ValidationError("Completionist duration cannot be negative");
  if (value.all !== undefined && value.all < 0) throw new ValidationError("All duration cannot be negative");
  return value;
}

export { createDuration };
export type { Duration };