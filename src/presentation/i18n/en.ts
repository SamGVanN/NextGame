/*
 * English dictionary: the texts of the interface in V1
 */

import type { Dictionary } from './Dictionary';

const EN: Dictionary = {
  app: {
    name: 'NextGame',
    loading: 'Opening your library…',
    outsideDesktop: {
      message: 'NextGame runs inside its desktop window: this browser page cannot open the library.',
      action: 'Start the application with "npm run tauri dev".',
    },
    startupFailed: {
      message: 'NextGame could not open its library.',
      action:
        'Close NextGame and start it again. If it fails again, the details below give the cause; ' +
        'your automatic backups are in the "backups" folder of the application data.',
    },
  },
  nav: {
    label: 'Main navigation',
    lists: 'Lists',
    ranking: 'Ranking',
    settings: 'Settings',
  },
  pages: {
    lists: { title: 'Lists', intro: 'Owned games and wish list, in your order.' },
    ranking: { title: 'Ranking', intro: 'What to play next, both lists together.' },
    settings: { title: 'Settings', intro: 'Lists of values, access to the APIs and your data.' },
  },
  common: {
    close: 'Close',
    dismiss: 'Dismiss',
    details: 'Details',
    noSelection: 'None',
    selected: (count) => (count === 1 ? '1 selected' : `${count} selected`),
    notifications: 'Notifications',
    cancel: 'Cancel',
    save: 'Save',
    notSet: '—',
    archived: (label) => `${label} (archived)`,
  },
  format: {
    hours: (value) => `${value} h`,
  },
  fields: {
    title: 'Title',
    list: 'List',
    platform: 'Platform',
    source: 'Source',
    genres: 'Genres',
    gameModes: 'Game modes',
    status: 'Status',
    releaseState: 'Release',
    metascore: 'Metascore',
    hltbMain: 'Main story',
    hltbMainExtra: 'Main + Extra',
    hltbCompletionist: 'Completionist',
    rating: 'Rating (0 to 10)',
    timePlayed: 'Time played',
    notes: 'Notes',
    coverUrl: 'Cover URL',
    releaseDate: 'Release date',
    rawgId: 'RAWG id',
    igdbId: 'IGDB id',
    manualRank: 'Rank in its list',
  },
  gameLists: { owned: 'Owned', wishlist: 'Wish list' },
  gameSheet: {
    addTitle: 'Add a game',
    editTitle: (title) => title,
    sections: {
      game: 'Game',
      progress: 'Progress',
      verdict: 'Your verdict',
      durations: 'Durations',
      metadata: 'Metadata',
    },
    hoursUnit: 'h',
    durationsHint: 'In hours, as HowLongToBeat gives them: 12.5 for 12 h 30.',
    sourceNeedsOwned: 'Only an owned game has a source.',
    required: 'Fill in the title and the platform to save.',
    added: (title) => `${title} added.`,
    saved: 'Changes saved.',
    delete: 'Delete',
    deleteConfirm: {
      title: 'Delete this game?',
      message: (title) => `"${title}" will be removed from your lists. This cannot be undone.`,
      confirm: 'Delete',
    },
    deleted: (title) => `${title} deleted.`,
  },
  addGame: {
    intro: 'Type the title, then search it on RAWG to fill in the cover, the Metascore and the release date.',
    search: 'Search RAWG',
    byHand: 'Enter by hand',
  },
  metadata: {
    searchRawg: 'Search RAWG',
    searchIgdb: 'Complete from IGDB',
    searching: 'Searching…',
    saveFirst: 'Save your changes first: applying metadata saves the game.',
    dataFrom: 'Data from',
    pickerTitle: (provider) => `Choose the game on ${provider}`,
    pickerIntro: (title) => `Several games match "${title}", or none has exactly this title. Choose the right one.`,
    noResult: (provider, title) => `${provider} found no game for "${title}". Check the title, or enter the values by hand.`,
    choose: 'Choose',
    released: (date) => `Released ${date}`,
    reviewTitle: (provider, title) => `${provider}: ${title}`,
    reviewIntro: 'Empty fields are filled. A field that already has a value changes only if you tick it.',
    columns: { field: 'Field', current: 'Current', proposed: 'Proposed', action: 'Apply' },
    fill: 'Filled',
    replace: 'Replace',
    same: 'Same value',
    apply: 'Apply',
    applied: 'Metadata applied.',
    nothingNew: 'This result brings nothing new for this game.',
  },
  lists: {
    addGame: 'Add a game',
    empty: 'No game in this list yet.',
    dragHint: 'Drag a game to change its rank.',
    finished: (count) => `Finished and abandoned (${count})`,
    coverAlt: (title) => `Cover of ${title}`,
    open: (title) => `Open ${title}`,
  },
  ranking: {
    columns: {
      position: '#',
      filteredPosition: 'In view',
      title: 'Title',
      manualRank: 'List rank',
      metascore: 'Metascore',
      main: 'Main',
      mainExtra: 'Main + Extra',
    },
    showFinished: 'Show finished',
    finishedTitle: 'Finished and abandoned',
    empty: 'No game to rank yet: add games in Lists.',
    noMatch: 'No game matches these filters.',
    count: (shown, total) => (shown === total ? `${total} games` : `${shown} of ${total} games`),
    filters: {
      label: 'Filters',
      metascoreMin: 'Metascore from',
      metascoreMax: 'Metascore to',
      search: 'Search in titles',
      noSource: 'No source',
      reset: 'Clear filters',
    },
  },
  errors: {
    provider: {
      not_configured: (provider) => ({
        message: `${provider} is not set up.`,
        action: `Enter its access keys in Settings, then try again.`,
      }),
      invalid_credentials: (provider) => ({
        message: `${provider} refused the access keys.`,
        action: 'Check them in Settings, then try again.',
      }),
      network_error: (provider) => ({
        message: `${provider} could not be reached.`,
        action: 'Check your internet connection, then try again.',
      }),
      unexpected_response: (provider) => ({
        message: `${provider} gave an answer NextGame does not understand.`,
        action: 'Try again later. If it keeps happening, enter the values by hand.',
      }),
    },
    validation: {
      message: 'This change was refused: some values are not valid.',
      action: 'Check the values against the details below, correct them, then try again.',
    },
    notFound: {
      message: 'This item no longer exists.',
      action: 'It may have been removed in the meantime: check the current data, then try again.',
    },
    unexpected: {
      message: 'Something went wrong.',
      action: 'Try again. If it happens again, restart NextGame.',
    },
  },
  providers: { rawg: 'RAWG', igdb: 'IGDB' },
  playStatus: {
    todo: 'To do',
    started: 'Started',
    playing: 'Playing',
    later: 'Maybe later',
    finished: 'Finished',
    abandoned: 'Abandoned (DNF)',
  },
  releaseState: {
    released: 'Released',
    early_access: 'Early Access',
    demo: 'Demo available',
    tba: 'Not released yet (TBA)',
  },
  gameMode: { solo: 'Solo', coop: 'Co-op', pvp: 'PvP', pve: 'PvE' },
};

export { EN };
