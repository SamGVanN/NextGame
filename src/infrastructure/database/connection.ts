/*
 * Database connection
 * Plugs a SqlDriver into Drizzle's sqlite-proxy: Drizzle builds the SQL, the driver runs it.
 */

import { drizzle, type SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import * as schema from './schema';
import type { SqlDriver } from './SqlDriver';

/** Connection string of the application database, resolved by the SQL plugin */
const DB_URL = 'sqlite:nextgame.db';

/** The Drizzle database used by the repositories */
type AppDatabase = SqliteRemoteDatabase<typeof schema>;

/**
 * Creates the Drizzle database on top of a driver.
 * `db.batch([...])` is the only way to write several statements atomically.
 * @param driver The SQLite engine
 */
function createDatabase(driver: SqlDriver): AppDatabase {
  return drizzle(
    async (sql, params, method) => {
      const rows = await driver.query(sql, params, method);
      // For 'get', sqlite-proxy expects the single row itself (undefined when there is none)
      return { rows: method === 'get' ? rows[0] : rows };
    },
    async (batch) => {
      const read = batch.find((statement) => statement.method !== 'run');
      if (read !== undefined) {
        // runBatch returns no rows: a read inside a batch would silently get nothing
        throw new Error(`Only write statements can be batched, got a '${read.method}': ${read.sql}`);
      }
      await driver.runBatch(batch.map(({ sql, params }) => ({ sql, params })));
      return batch.map(() => ({ rows: [] }));
    },
    { schema }
  );
}

export { DB_URL, createDatabase };
export type { AppDatabase };
