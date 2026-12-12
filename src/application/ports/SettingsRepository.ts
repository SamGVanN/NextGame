/*
 * SettingsRepository Port
 * The settings of the application: access to the APIs. Not a domain concept, hence a port of the
 * application layer. Stored in clear in <appDataDir>/settings.json (data-safety.md), never in a
 * backup.
 */

/**
 * An IGDB access token, obtained from Twitch with the client credentials
 * @interface
 */
interface IgdbToken {
  accessToken: string;
  expiresAt: Date;
}

/**
 * Access to the APIs; null when not entered
 * @interface
 */
interface Settings {
  rawgApiKey: string | null;
  igdbClientId: string | null;
  igdbClientSecret: string | null;
  /** Last token obtained, renewed when it expires */
  igdbToken: IgdbToken | null;
}

/** Settings before the user enters anything */
const EMPTY_SETTINGS: Settings = { rawgApiKey: null, igdbClientId: null, igdbClientSecret: null, igdbToken: null };

/**
 * Reading and writing of the settings
 * @interface
 */
interface SettingsRepository {
  /**
   * Reads the settings
   * @returns The saved settings, or EMPTY_SETTINGS if none were saved
   * @throws {ValidationError} If the settings file is damaged
   */
  load(): Promise<Settings>;

  /**
   * Replaces the settings
   * @param settings All the settings
   */
  save(settings: Settings): Promise<void>;
}

export { EMPTY_SETTINGS };
export type { IgdbToken, Settings, SettingsRepository };
