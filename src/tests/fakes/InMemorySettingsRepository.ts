/*
 * InMemorySettingsRepository
 * Test double of the SettingsRepository port. The settings are copied on the way in and out, so
 * a test only sees what was saved; reading can be made to fail like a damaged file.
 */

import { EMPTY_SETTINGS, type Settings, type SettingsRepository } from '../../application/ports/SettingsRepository';

/**
 * SettingsRepository kept in memory
 */
class InMemorySettingsRepository implements SettingsRepository {
  private settings: Settings;
  private loadFailure: Error | null = null;
  /** Number of saves, to check that a token is renewed or kept */
  saves = 0;

  /**
   * @param settings The settings already saved
   */
  constructor(settings: Partial<Settings> = {}) {
    this.settings = structuredClone({ ...EMPTY_SETTINGS, ...settings });
  }

  /** Makes every load fail, until a save replaces the settings */
  breakFile(error: Error): void {
    this.loadFailure = error;
  }

  /** The saved settings, without going through load() */
  current(): Settings {
    return structuredClone(this.settings);
  }

  async load(): Promise<Settings> {
    if (this.loadFailure !== null) throw this.loadFailure;
    return structuredClone(this.settings);
  }

  async save(settings: Settings): Promise<void> {
    this.settings = structuredClone(settings);
    this.loadFailure = null;
    this.saves += 1;
  }
}

export { InMemorySettingsRepository };
