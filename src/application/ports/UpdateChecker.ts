/*
 * UpdateChecker Port
 * Finds a newer version of NextGame among the published releases of the project, installs it and
 * restarts the application (plan 13). Not a domain concept: a port of the application layer.
 */

/**
 * Where the download of an update stands
 * @interface
 */
interface DownloadProgress {
  /** Bytes received so far */
  downloaded: number;
  /** Size of the download, null when the server does not give it */
  total: number | null;
}

/**
 * A newer version, found by check()
 * @interface
 */
interface AvailableUpdate {
  /** Its version number, such as 0.4.0 */
  version: string;
  /**
   * Downloads the installer, checks its signature, then installs it. On Windows the installer
   * closes the application itself.
   * @param onProgress Called as the download goes
   * @throws {UpdateError} If the download, the signature or the installation fails
   */
  install(onProgress: (progress: DownloadProgress) => void): Promise<void>;
}

/**
 * The updates of the application
 * @interface
 */
interface UpdateChecker {
  /**
   * Looks for a newer version
   * @returns The newer version, or null if the application is up to date
   * @throws {UpdateError} If the releases could not be read
   */
  check(): Promise<AvailableUpdate | null>;

  /** Restarts the application, on the version just installed */
  restart(): Promise<void>;
}

export type { AvailableUpdate, DownloadProgress, UpdateChecker };
