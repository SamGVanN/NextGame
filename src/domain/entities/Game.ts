/*
 * Game Entity
 * Represents a video game in the system
 */

import type { ManualRank } from '../value-objects/ManualRank';
import type { Metascore } from '../value-objects/Metascore';
import { isPlatform, type Platform } from '../value-objects/Platform';
import { isGenre, type Genre } from '../value-objects/Genre';
import type { HLTB } from '../value-objects/HLTB';
import { MIN_MANUAL_RANK } from '../constants';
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
  // Validate parameters. Branded values can still arrive unchecked from storage or a backup
  // file, so the invariants are re-checked here rather than trusted from the types alone.
  if (params.id.trim() === '') throw new ValidationError('Id is required');
  const title = params.title.trim();
  if (title === '') throw new ValidationError('Title is required');
  if (!Number.isInteger(params.manualRank) || params.manualRank < MIN_MANUAL_RANK) {
    throw new ValidationError(`Manual rank must be an integer ≥ ${MIN_MANUAL_RANK}`);
  }
  if (!isPlatform(params.platform)) throw new ValidationError(`Invalid platform: ${params.platform}`);
  const invalidGenre = params.genres.find((genre) => !isGenre(genre));
  if (invalidGenre !== undefined) throw new ValidationError(`Invalid genre: ${invalidGenre}`);

  const now = new Date();
  // `??` and not `||`: 0 is a valid metascore and a valid duration, it must not become null
  return {
    id: params.id,
    title,
    owned: params.owned,
    manualRank: params.manualRank,
    platform: params.platform,
    genres: [...params.genres],
    metascore: params.metascore ?? null,
    hltbMain: params.hltbMain ?? null,
    hltbCompletionist: params.hltbCompletionist ?? null,
    notes: params.notes ?? '',
    createdAt: params.createdAt ?? now,
    updatedAt: params.updatedAt ?? now,
  };
}

export { createGame };
export type { Game };