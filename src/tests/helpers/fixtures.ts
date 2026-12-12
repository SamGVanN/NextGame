/*
 * Test helper: reads the API answers recorded in src/tests/fixtures/ (scripts/record-api-fixtures.mjs)
 * Not a spec file.
 */

import { readFileSync } from 'node:fs';

/**
 * A recorded JSON body
 * @param path Path under src/tests/fixtures/
 */
function fixture(path: string): unknown {
  return JSON.parse(readFileSync(new URL(`../fixtures/${path}`, import.meta.url), 'utf8'));
}

/**
 * A recorded error answer: its status and body
 * @param path Path under src/tests/fixtures/
 */
function recordedError(path: string): { status: number; body: unknown } {
  return fixture(path) as { status: number; body: unknown };
}

export { fixture, recordedError };
