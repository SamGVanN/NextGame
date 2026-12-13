/*
 * Links
 * The pages the interface opens in the browser. Each one must also be allowed to the opener
 * plugin in src-tauri/capabilities/default.json (checked by tauri-config.spec.ts).
 */

/** RAWG asks for an active hyperlink wherever its data is shown (rawg.io/apidocs) */
const RAWG_HOME = 'https://rawg.io/';

/** Where a free RAWG API key is created */
const RAWG_API_KEY_PAGE = 'https://rawg.io/apidocs';

/** Where the Twitch application that gives the IGDB Client ID and Client Secret is created */
const TWITCH_CONSOLE = 'https://dev.twitch.tv/console';

/** Every page the interface opens */
const EXTERNAL_LINKS = [RAWG_HOME, RAWG_API_KEY_PAGE, TWITCH_CONSOLE] as const;

export { EXTERNAL_LINKS, RAWG_API_KEY_PAGE, RAWG_HOME, TWITCH_CONSOLE };
