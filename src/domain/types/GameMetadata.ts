/*
 * GameMetadata Type
 * Represents game metadata from external APIs
 */

/**
 * Type representing game metadata from external APIs
 * @interface
 */
interface GameMetadata {
  title: string;
  platform?: string;
  genres?: string[];
  metascore?: number;
  releaseYear?: number;
  coverUrl?: string;
  description?: string;
  externalId?: string;    // ID from the API source
  source: 'rawg' | 'igdb' | 'hltb';
}

export type { GameMetadata };