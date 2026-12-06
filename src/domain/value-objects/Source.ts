/*
 * Source Value Object
 * Represents where a game was purchased/obtained from
 */

import { ValidationError } from '../errors/ValidationError';

/**
 * Type representing a game source
 * @typedef {'Steam' | 'Battle.net' | 'Epic' | 'GOG' | 'Physical' | 'Xbox Store' | 'PlayStation Store' | 'Nintendo eShop' | 'Other'} Source
 */
type Source = 'Steam' | 'Battle.net' | 'Epic' | 'GOG' | 'Physical' | 'Xbox Store' | 'PlayStation Store' | 'Nintendo eShop' | 'Other';

/**
 * Creates a new Source instance
 * @param value The source name
 * @returns Source instance
 * @throws {ValidationError} If source is not valid
 */
function createSource(value: string): Source {
  const validSources: Source[] = ['Steam', 'Battle.net', 'Epic', 'GOG', 'Physical', 'Xbox Store', 'PlayStation Store', 'Nintendo eShop'];
  if (!validSources.includes(value as Source)) {
    throw new ValidationError(`Invalid source: ${value}`);
  }
  return value as Source;
}

export { createSource };
export type { Source };