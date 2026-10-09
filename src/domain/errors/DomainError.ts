/*
 * DomainError
 * Base class for domain-specific errors
 */

/**
 * Base class for domain-specific errors
 * @class
 */
class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export { DomainError };