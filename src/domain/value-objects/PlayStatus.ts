/*
 * PlayStatus Value Object
 * The player's progress on a game. It decides whether the game takes part in the ranking.
 */

import { ValidationError } from '../errors/ValidationError';

/** Allowed codes. The `PlayStatus` type is derived from this list, so both always match. */
const PLAY_STATUSES = ['todo', 'started', 'playing', 'later', 'finished', 'abandoned'] as const;

/** The player's progress on a game */
type PlayStatus = (typeof PLAY_STATUSES)[number];

/** Statuses whose games have a manual rank and take part in the ranking */
const RANKABLE_PLAY_STATUSES: readonly PlayStatus[] = ['todo', 'started', 'playing', 'later'];

/** Labels shown to the user (codes stay in English, labels are in French) */
const PLAY_STATUS_LABELS: Readonly<Record<PlayStatus, string>> = {
  todo: 'À faire',
  started: 'Commencé',
  playing: 'En train de jouer',
  later: 'Peut-être plus tard',
  finished: 'Terminé',
  abandoned: 'Abandonné (DNF)',
};

/**
 * Type guard: tells whether a string is a valid PlayStatus code
 * @param value The value to check
 */
function isPlayStatus(value: string): value is PlayStatus {
  return PLAY_STATUSES.some((allowed) => allowed === value);
}

/**
 * Tells whether games with this status are ranked (finished and abandoned games are not)
 * @param status The status to check
 */
function isRankableStatus(status: PlayStatus): boolean {
  return RANKABLE_PLAY_STATUSES.includes(status);
}

/**
 * Creates a PlayStatus from a string
 * @param value The raw code
 * @returns The validated PlayStatus
 * @throws {ValidationError} If the value is not one of PLAY_STATUSES
 */
function createPlayStatus(value: string): PlayStatus {
  if (!isPlayStatus(value)) {
    throw new ValidationError(`Invalid play status: ${value}`);
  }
  return value;
}

export { PLAY_STATUSES, PLAY_STATUS_LABELS, createPlayStatus, isPlayStatus, isRankableStatus };
export type { PlayStatus };
