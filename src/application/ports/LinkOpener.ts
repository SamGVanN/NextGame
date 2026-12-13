/*
 * LinkOpener Port
 * Opens a web page in the default browser of the user: the NextGame window does not open links
 * itself. Used for the active hyperlink to RAWG that its terms require.
 */

/**
 * Opens web pages outside the application
 * @interface
 */
interface LinkOpener {
  /**
   * Opens a page in the default browser
   * @param url An address the application is allowed to open
   * @throws {Error} If the address is not allowed or no browser could open it
   */
  open(url: string): Promise<void>;
}

export type { LinkOpener };
