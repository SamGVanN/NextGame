/*
 * Links
 * The pages the interface opens in the browser. Each one must also be allowed to the opener
 * plugin in src-tauri/capabilities/default.json (checked by tauri-config.spec.ts).
 */

/** RAWG asks for an active hyperlink wherever its data is shown (rawg.io/apidocs) */
const RAWG_HOME = 'https://rawg.io/';

export { RAWG_HOME };
