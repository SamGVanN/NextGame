/*
 * SqlDriver
 * What Drizzle needs from a SQLite engine. Two implementations run the same repository code:
 * TauriSqlDriver in the application, a better-sqlite3 driver in the tests.
 */

/** Drizzle's sqlite-proxy query methods */
type SqlMethod = 'run' | 'all' | 'values' | 'get';

/** One SQL statement with its positional parameters */
interface SqlStatement {
  sql: string;
  params: unknown[];
}

/**
 * A SQLite engine as seen by Drizzle
 * @interface
 */
interface SqlDriver {
  /**
   * Runs one statement
   * @returns The rows, each as an array of column values in select order (empty for 'run')
   */
  query(sql: string, params: unknown[], method: SqlMethod): Promise<unknown[][]>;

  /**
   * Runs write statements atomically: all are applied or none is
   * @param statements The statements, in order
   */
  runBatch(statements: readonly SqlStatement[]): Promise<void>;
}

export type { SqlDriver, SqlMethod, SqlStatement };
