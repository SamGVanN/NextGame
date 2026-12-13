/*
 * FakeLinkOpener
 * Test double of the LinkOpener port: records the pages opened, and can be made to fail.
 */

import type { LinkOpener } from '../../application/ports/LinkOpener';

/**
 * Link opener that opens nothing
 */
class FakeLinkOpener implements LinkOpener {
  private failure: Error | null = null;
  /** Addresses opened, in order */
  readonly opened: string[] = [];

  /** Makes the next opening reject with this error */
  failNext(error: Error): void {
    this.failure = error;
  }

  async open(url: string): Promise<void> {
    const failure = this.failure;
    this.failure = null;
    if (failure !== null) throw failure;
    this.opened.push(url);
  }
}

export { FakeLinkOpener };
