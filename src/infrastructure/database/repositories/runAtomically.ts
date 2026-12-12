/*
 * runAtomically
 * Sends write statements as one batch: all are applied or none is (see SqlDriver.runBatch).
 */

import type { BatchItem } from 'drizzle-orm/batch';
import type { AppDatabase } from '../connection';

/**
 * Runs write statements atomically. Does nothing for an empty list.
 * @param db The database
 * @param statements Drizzle write queries, in order
 */
async function runAtomically(db: AppDatabase, statements: readonly BatchItem<'sqlite'>[]): Promise<void> {
  const [first, ...rest] = statements;
  if (first === undefined) return;
  await db.batch([first, ...rest]);
}

export { runAtomically };
