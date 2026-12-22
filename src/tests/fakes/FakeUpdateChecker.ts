/*
 * FakeUpdateChecker
 * Test double of the UpdateChecker port: says the application is up to date until a test offers
 * a version, records the installations and restarts, and can be made to fail at each stage.
 */

import type { AvailableUpdate, DownloadProgress, UpdateChecker } from '../../application/ports/UpdateChecker';

/** What a test sees of the fake, in the order things happened */
type UpdateEvent = 'check' | `install ${string}` | 'restart';

/**
 * UpdateChecker that serves what a test set
 */
class FakeUpdateChecker implements UpdateChecker {
  private offered: string | null = null;
  private checkFailure: Error | null = null;
  private installFailure: Error | null = null;
  /** The progress reported by an installation, for the download bar */
  progress: DownloadProgress[] = [{ downloaded: 50, total: 100 }, { downloaded: 100, total: 100 }];
  /** What was called, in order */
  readonly events: UpdateEvent[] = [];
  /** Lets a test hold the search, to see what the interface shows meanwhile */
  hold: Promise<void> = Promise.resolve();
  /** Lets a test hold the installation after the download progress, to see it on screen */
  installHold: Promise<void> = Promise.resolve();

  /**
   * Offers a newer version
   * @param version Its number
   */
  offer(version: string): void {
    this.offered = version;
  }

  /** Makes every search fail with this error */
  failCheck(error: Error): void {
    this.checkFailure = error;
  }

  /** Makes every installation fail with this error; null lets them succeed again */
  failInstall(error: Error | null): void {
    this.installFailure = error;
  }

  async check(): Promise<AvailableUpdate | null> {
    this.events.push('check');
    await this.hold;
    if (this.checkFailure !== null) throw this.checkFailure;
    const version = this.offered;
    if (version === null) return null;
    return {
      version,
      install: async (onProgress) => {
        this.events.push(`install ${version}`);
        if (this.installFailure !== null) throw this.installFailure;
        for (const step of this.progress) onProgress(step);
        await this.installHold;
      },
    };
  }

  async restart(): Promise<void> {
    this.events.push('restart');
  }
}

export { FakeUpdateChecker };
