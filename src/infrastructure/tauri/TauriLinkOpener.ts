/*
 * TauriLinkOpener
 * Opens a page in the default browser through tauri-plugin-opener. The plugin only opens the
 * addresses allowed in src-tauri/capabilities/default.json, and refuses the others.
 */

import type { LinkOpener } from '../../application/ports/LinkOpener';

/** openUrl of the plugin, injected so that tests can pass a fake one */
type OpenUrl = (url: string) => Promise<void>;

/**
 * Link opener on the opener plugin
 * @param openUrl openUrl of @tauri-apps/plugin-opener
 */
function createTauriLinkOpener(openUrl: OpenUrl): LinkOpener {
  return {
    async open(url: string): Promise<void> {
      try {
        await openUrl(url);
      } catch (error) {
        // The plugin rejects with a plain string: turn it into an Error that names the page
        const cause = error instanceof Error ? error.message : String(error);
        throw new Error(`Could not open ${url} in the browser: ${cause}`);
      }
    },
  };
}

export { createTauriLinkOpener };
