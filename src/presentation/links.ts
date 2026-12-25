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

/** The releases of NextGame: where a version is downloaded by hand, and what the updater reads */
const RELEASES_PAGE = 'https://github.com/SamGVanN/NextGame/releases';

/** Every fixed page the interface opens */
const EXTERNAL_LINKS = [RAWG_HOME, RAWG_API_KEY_PAGE, TWITCH_CONSOLE, RELEASES_PAGE] as const;

/** The search page of HowLongToBeat, followed by the searched title */
const HLTB_SEARCH = 'https://howlongtobeat.com/?q=';

/** The opener pattern (a glob, where ? is any one character) that allows the HowLongToBeat searches */
const HLTB_SEARCH_SCOPE = `${HLTB_SEARCH}*`;

/** The game search of Metacritic: the search page, then the title, then the games category */
const METACRITIC_SEARCH = 'https://www.metacritic.com/search/';

/** The opener pattern that allows the Metacritic searches */
const METACRITIC_SEARCH_SCOPE = `${METACRITIC_SEARCH}*`;

/** The release page of a version, whose tag is v followed by the version (release.yml) */
const RELEASE_NOTES = `${RELEASES_PAGE}/tag/v`;

/** The opener pattern that allows the release page of any version */
const RELEASE_NOTES_SCOPE = `${RELEASE_NOTES}*`;

/**
 * The release page of a version: what is new in it
 * @param version The version, such as 0.4.0
 */
function releaseNotesUrl(version: string): string {
  return RELEASE_NOTES + encodeURIComponent(version);
}

/**
 * The HowLongToBeat search for a title: the site has no API, the user copies the durations
 * (api-providers.md)
 * @param title The title of the game, not empty
 */
function hltbSearchUrl(title: string): string {
  return HLTB_SEARCH + encodeURIComponent(title.trim());
}

/**
 * The Metacritic search for a title, among games only: its page has the reviews behind the
 * Metascore. Nothing is read by the application (api-providers.md).
 * @param title The title of the game, not empty
 */
function metacriticSearchUrl(title: string): string {
  return `${METACRITIC_SEARCH}${encodeURIComponent(title.trim())}/?category=13`;
}

export {
  EXTERNAL_LINKS,
  HLTB_SEARCH_SCOPE,
  METACRITIC_SEARCH_SCOPE,
  RAWG_API_KEY_PAGE,
  RAWG_HOME,
  RELEASES_PAGE,
  RELEASE_NOTES_SCOPE,
  TWITCH_CONSOLE,
  hltbSearchUrl,
  metacriticSearchUrl,
  releaseNotesUrl,
};
