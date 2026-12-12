/*
 * Logger Port
 * Where the application writes what went wrong. A message never contains a key, a secret or a
 * token: callers remove them before logging.
 */

/**
 * The log of the application
 * @interface
 */
interface Logger {
  /** An expected failure that the user sees, with what to do (missing key, no network...) */
  info(message: string): void;
  /** A failure the user cannot solve: an API that answers something unexpected */
  error(message: string): void;
}

export type { Logger };
