/*
 * InMemoryUpdatePreferences
 * Test double of the UpdatePreferencesRepository port; reading can be made to fail like damaged
 * preferences in the settings file.
 */

import {
  DEFAULT_UPDATE_PREFERENCES,
  type UpdatePreferences,
  type UpdatePreferencesRepository,
} from '../../application/ports/UpdatePreferencesRepository';

/**
 * UpdatePreferencesRepository kept in memory
 */
class InMemoryUpdatePreferences implements UpdatePreferencesRepository {
  private preferences: UpdatePreferences;
  private loadFailure: Error | null = null;

  /**
   * @param preferences The preferences already saved
   */
  constructor(preferences: UpdatePreferences = DEFAULT_UPDATE_PREFERENCES) {
    this.preferences = { ...preferences };
  }

  /** Makes every load fail, until a save replaces the preferences */
  breakFile(error: Error): void {
    this.loadFailure = error;
  }

  /** The saved preferences, without going through load() */
  current(): UpdatePreferences {
    return { ...this.preferences };
  }

  async load(): Promise<UpdatePreferences> {
    if (this.loadFailure !== null) throw this.loadFailure;
    return { ...this.preferences };
  }

  async save(preferences: UpdatePreferences): Promise<void> {
    this.preferences = { ...preferences };
    this.loadFailure = null;
  }
}

export { InMemoryUpdatePreferences };
