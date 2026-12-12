/*
 * MemoryLogger
 * Test double of the Logger port: keeps every message, to check what is logged and that no
 * secret ever is.
 */

import type { Logger } from '../../application/ports/Logger';

/**
 * Logger that remembers
 */
class MemoryLogger implements Logger {
  readonly entries: { level: 'info' | 'error'; message: string }[] = [];

  info(message: string): void {
    this.entries.push({ level: 'info', message });
  }

  error(message: string): void {
    this.entries.push({ level: 'error', message });
  }

  /** Every logged message, joined, to search for a secret */
  text(): string {
    return this.entries.map((entry) => entry.message).join('\n');
  }
}

export { MemoryLogger };
