/*
 * TauriSqlDriver
 * SqlDriver of the application: tauri-plugin-sql for single statements, the Rust command
 * run_batch for atomic batches (the plugin has no transaction, see src-tauri/src/batch.rs).
 */

import Database from '@tauri-apps/plugin-sql';
import { invoke } from '@tauri-apps/api/core';
import type { SqlDriver } from './SqlDriver';

/**
 * Opens the database (the plugin applies pending migrations at this point) and returns its driver
 * @param dbUrl Connection string, e.g. 'sqlite:nextgame.db'
 */
async function createTauriSqlDriver(dbUrl: string): Promise<SqlDriver> {
  const database = await Database.load(dbUrl);
  return {
    async query(sql, params, method) {
      if (method === 'run') {
        await database.execute(sql, params);
        return [];
      }
      const rows = await database.select<Record<string, unknown>[]>(sql, params);
      // The plugin returns objects keyed by column name, in select order; sqlite-proxy wants
      // arrays. Two columns with the same name would collapse: repositories avoid joins.
      return rows.map((row) => Object.values(row));
    },
    async runBatch(statements) {
      await invoke('run_batch', { db: dbUrl, statements });
    },
  };
}

export { createTauriSqlDriver };
