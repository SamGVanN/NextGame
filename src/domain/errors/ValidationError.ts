/*
 * ValidationError
 * Error thrown when validation fails
 */

import { DomainError } from './DomainError';

/**
 * Error thrown when validation fails
 * @class
 */
class ValidationError extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export { ValidationError };