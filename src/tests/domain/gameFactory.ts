/*
 * Test helpers to build games through the domain factories
 * Not a spec file: shared by the domain tests.
 */

import { createGame, type CreateGameParams, type Game } from '../../domain/entities/Game';
import { createManualRank, type ManualRank } from '../../domain/value-objects/ManualRank';

/** Fixed reference ids, standing for entries of the platform, source and genre lists */
const PLATFORM_PC = '6d1f0b2a-7c3e-4f5a-8b6c-9d0e1f2a3b4c';
const SOURCE_STEAM = '7e2a1c3b-8d4f-4a6b-9c7d-0e1f2a3b4c5d';
const GENRE_RPG = '8f3b2d4c-9e5a-4b7c-ad8e-1f2a3b4c5d6e';
const GENRE_ACTION = '9a4c3e5d-0f6b-4c8d-be9f-2a3b4c5d6e7f';

/**
 * Shorthand for a validated manual rank
 * @param value Integer ≥ 1
 */
function rank(value: number): ManualRank {
  return createManualRank(value);
}

/**
 * Parameters of a valid owned PC game ranked first, to be overridden by each test
 * @param overrides Fields to change
 */
function gameParams(overrides: Partial<CreateGameParams> = {}): CreateGameParams {
  return {
    id: crypto.randomUUID(),
    title: 'Test Game',
    owned: true,
    manualRank: rank(1),
    platformId: PLATFORM_PC,
    status: 'todo',
    releaseState: 'released',
    ...overrides,
  };
}

/**
 * Builds a game through createGame(), so that tests also exercise its invariants
 * @param overrides Fields to change
 */
function makeGame(overrides: Partial<CreateGameParams> = {}): Game {
  return createGame(gameParams(overrides));
}

export { GENRE_ACTION, GENRE_RPG, PLATFORM_PC, SOURCE_STEAM, gameParams, makeGame, rank };
