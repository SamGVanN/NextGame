/*
 * FileDialog Port
 * The native dialogs where the user chooses the file of an export or an import. The page cannot
 * show them itself: the composition root plugs tauri-plugin-dialog in.
 */

/**
 * Choice of a backup file on the disk
 * @interface
 */
interface FileDialog {
  /**
   * Asks where to save a backup file
   * @param defaultName The file name proposed
   * @returns The chosen path, or null if the user cancelled
   */
  chooseSaveLocation(defaultName: string): Promise<string | null>;

  /**
   * Asks which backup file to open
   * @returns The chosen path, or null if the user cancelled
   */
  chooseFileToOpen(): Promise<string | null>;
}

export type { FileDialog };
