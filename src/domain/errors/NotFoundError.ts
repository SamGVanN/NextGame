/*
 * NotFoundError
 * Error thrown when an entity is not found
 */

import { DomainError } from './DomainError';

/**
 * Error thrown when an entity is not found
 * @class
 */
class NotFoundError extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export { NotFoundError };