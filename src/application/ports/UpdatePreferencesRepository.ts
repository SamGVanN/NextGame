/*
 * UpdatePreferencesRepository Port
 * Whether NextGame looks for a newer version when it starts (APP-09). Stored next to the API
 * access in <appDataDir>/settings.json (data-safety.md), never in a backup.
 */

/**
 * The choices of the user about updates
 * @interface
 */
interface UpdatePreferences {
  /** Look for a newer version at each start; off until the user turns it on */
  checkAtStartup: boolean;
}

/** Preferences before the user changes anything */
const DEFAULT_UPDATE_PREFERENCES: UpdatePreferences = { checkAtStartup: false };

/**
 * Reading and writing of the update preferences
 * @interface
 */
interface UpdatePreferencesRepository {
  /**
   * Reads the preferences
   * @returns The saved preferences, or DEFAULT_UPDATE_PREFERENCES if none were saved
   * @throws {ValidationError} If they are damaged in the settings file
   */
  load(): Promise<UpdatePreferences>;

  /**
   * Replaces the preferences
   * @param preferences All the preferences
   */
  save(preferences: UpdatePreferences): Promise<void>;
}

export { DEFAULT_UPDATE_PREFERENCES };
export type { UpdatePreferences, UpdatePreferencesRepository };
