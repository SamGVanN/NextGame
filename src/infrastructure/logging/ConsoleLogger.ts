/*
 * ConsoleLogger
 * Logger of the application: the console of the webview. A log file is not kept yet (suite of
 * phase 05).
 */

import type { Logger } from '../../application/ports/Logger';

/**
 * Logger writing to the console
 */
class ConsoleLogger implements Logger {
  info(message: string): void {
    console.info(`[NextGame] ${message}`);
  }

  error(message: string): void {
    console.error(`[NextGame] ${message}`);
  }
}

export { ConsoleLogger };
