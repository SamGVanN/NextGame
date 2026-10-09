/*
 * Game Entity
 * Represents a video game in the system
 */

import { ManualRank } from '../value-objects/ManualRank';
import { Metascore } from '../value-objects/Metascore';
import { Platform } from '../value-objects/Platform';
import { Genre } from '../value-objects/Genre';
import { HLTB } from '../value-objects/HLTB';
import { ValidationError } from '../errors/ValidationError';

/**
 * Interface representing a video game
 * @interface
 */
interface Game {
  id: string;             // UUID v4
  title: string;         // Required, non-empty
  owned: boolean;        // true = possédé, false = wishlist
  manualRank: ManualRank; // Nombre ≥ 1
  platform: Platform;     // Ex: "PC", "PS5", "Switch"
  genres: Genre[];        // Array of genres
  metascore: Metascore | null;  // 0-100 ou null
  hltbMain: HLTB | null;        // Minutes ou null
  hltbCompletionist: HLTB | null; // Minutes ou null
  notes: string;          // Optionnel, texte libre
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Creates a new Game instance
 * @param params Game parameters
 * @returns Game instance
 * @throws {ValidationError} If validation fails
 */
function createGame(params: {
  id: string;
  title: string;
  owned: boolean;
  manualRank: ManualRank;
  platform: Platform;
  genres: Genre[];
  metascore?: Metascore | null;
  hltbMain?: HLTB | null;
  hltbCompletionist?: HLTB | null;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}): Game {
  // Validate parameters
  if (!params.title) throw new ValidationError("Title is required");
  if (params.manualRank < 1) throw new ValidationError("Manual rank must be ≥ 1");
  
  return {
    id: params.id,
    title: params.title,
    owned: params.owned,
    manualRank: params.manualRank,
    platform: params.platform,
    genres: params.genres,
    metascore: params.metascore || null,
    hltbMain: params.hltbMain || null,
    hltbCompletionist: params.hltbCompletionist || null,
    notes: params.notes || "",
    createdAt: params.createdAt || new Date(),
    updatedAt: params.updatedAt || new Date(),
  };
}

export { Game, createGame };