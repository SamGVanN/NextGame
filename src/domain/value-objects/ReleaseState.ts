/*
 * ReleaseState Value Object
 * Whether a game can be played yet, independently of the player's progress
 */

import { ValidationError } from '../errors/ValidationError';

/** Allowed codes. The `ReleaseState` type is derived from this list, so both always match. */
const RELEASE_STATES = ['released', 'early_access', 'demo', 'tba'] as const;

/** Whether a game can be played yet */
type ReleaseState = (typeof RELEASE_STATES)[number];

/** Labels shown to the user (codes stay in English, labels are in French) */
const RELEASE_STATE_LABELS: Readonly<Record<ReleaseState, string>> = {
  released: 'Sorti',
  early_access: 'Early Access',
  demo: 'Démo disponible',
  tba: 'Pas encore sorti (TBA)',
};

/**
 * Type guard: tells whether a string is a valid ReleaseState code
 * @param value The value to check
 */
function isReleaseState(value: string): value is ReleaseState {
  return RELEASE_STATES.some((allowed) => allowed === value);
}

/**
 * Creates a ReleaseState from a string
 * @param value The raw code
 * @returns The validated ReleaseState
 * @throws {ValidationError} If the value is not one of RELEASE_STATES
 */
function createReleaseState(value: string): ReleaseState {
  if (!isReleaseState(value)) {
    throw new ValidationError(`Invalid release state: ${value}`);
  }
  return value;
}

export { RELEASE_STATES, RELEASE_STATE_LABELS, createReleaseState, isReleaseState };
export type { ReleaseState };
