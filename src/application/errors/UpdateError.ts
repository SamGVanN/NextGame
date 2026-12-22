/*
 * UpdateError
 * Failure of the search for a newer version or of its installation. Its stage tells the interface
 * what the user can do; refused marks an installer whose signature does not match.
 */

/** When it failed: reading the releases, or downloading and installing the new version */
type UpdateStage = 'check' | 'install';

/**
 * Failure of an update
 * @class
 */
class UpdateError extends Error {
  /**
   * @param stage check: the releases could not be read; install: the download or the installation
   *   failed
   * @param refused True if the installer was refused because its signature does not match
   * @param message What happened, from the updater
   */
  constructor(
    readonly stage: UpdateStage,
    readonly refused: boolean,
    message: string
  ) {
    super(message);
    this.name = 'UpdateError';
  }
}

export { UpdateError };
export type { UpdateStage };
