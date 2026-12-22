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
    lists: { title: 'Lists', intro: 'Owned games and wish list, in your order. Drag a game to change its rank.' },
    values: {
      title: 'Platforms, sources & genres',
      intro:
        'The values offered in the game sheets and the filters. A value is never deleted: archive it, ' +
        'and the games that use it keep it.',
    },
    ranking: { title: 'Ranking', intro: 'What to play next, both lists together.' },
    settings: { title: 'Settings', intro: 'Access to the APIs, your data and the version of NextGame.' },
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
    notSetYet: 'Not set yet',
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
    coverUrl: 'Cover URL (portrait)',
    bannerUrl: 'Banner URL (landscape)',
    releaseDate: 'Release date',
    rawgId: 'RAWG id',
    igdbId: 'IGDB id',
    manualRank: 'Rank in its list',
  },
  gameLists: { owned: 'Owned', wishlist: 'Wish list' },
  gameSheet: {
    addTitle: 'New game',
    editTitle: (title) => title,
    sections: {
      game: 'Game',
      verdict: 'Your verdict',
      durations: 'Durations',
      metadata: 'Metadata',
    },
    hoursUnit: 'h',
    durationsHint: 'In hours, as HowLongToBeat gives them: 12.5 for 12 h 30.',
    searchHltb: 'Search on HowLongToBeat',
    sourceNeedsOwned: 'Only an owned game has a source.',
    required: 'Fill in the title to save.',
    sameGame: (title, by) =>
      by === 'title'
        ? `${title} is already in your lists: give this game another title to save it.`
        : `${title} is already in your lists with this ${by === 'rawgId' ? 'RAWG' : 'IGDB'} id: clear it, or pick another result, to save this game.`,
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
    intro: 'Type the title, then search it on RAWG to fill in the banner, the Metascore and the release date.',
    search: 'Search RAWG',
    byHand: 'Enter by hand',
    alreadyThere: (title) => `${title} is already in your lists. Search it on the Lists page to open it.`,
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
  fill: {
    fromProvider: (provider) => `Fill missing metadata from ${provider}`,
    progress: (provider, done, total) => `Filling from ${provider}… ${done} / ${total}`,
    starting: (provider) => `Filling from ${provider}…`,
    stop: 'Stop',
    stopping: 'Stopping…',
    nothingToFill: (provider) => `Every game already has what ${provider} can fill.`,
    queueTitle: (provider, position, total) => `Choose the game on ${provider} (${position} / ${total})`,
    queueIntro: (title) =>
      `Several results for "${title}", and none is clearly this game. Choose the right one: only its empty fields are filled.`,
    queueShortcuts: 'Keys 1 to 9 choose a result, S skips the game.',
    chooseNumber: (n, title) => `Choose ${n}: ${title}`,
    takenBy: (title) => `Already in your lists: ${title}`,
    skip: 'Skip',
    stopChoosing: 'Stop choosing',
    reportTitle: (provider) => `Missing metadata from ${provider}`,
    completed: (count) => (count === 1 ? '1 game completed.' : `${count} games completed.`),
    unchanged: (count) =>
      count === 1 ? '1 game found with nothing new to add.' : `${count} games found with nothing new to add.`,
    stopped: 'Stopped before the end: the other games were not searched.',
    interrupted: 'Stopped by an error: see its message. The other games were not searched.',
    backup: (name) => `Your library was backed up first: ${name} (Settings, automatic backups).`,
    completedList: 'Completed games',
    toDoTitle: (count) => `To complete by hand (${count})`,
    toDoIntro: 'Open a game to search it under another title, or to enter its values.',
    reasons: {
      no_result: (provider) => `${provider} found no game with this title`,
      id_not_found: (provider) => `Its ${provider} id is not among the results for this title`,
      in_library: (provider, title) =>
        `Its ${provider} result is already in your lists: ${title}. If it is the same game, delete one of them`,
      all_in_library: (provider) =>
        `Every ${provider} result is already in your lists. If it is one of them, delete this game`,
      skipped: 'Skipped',
      not_reviewed: 'Not chosen: the choice was stopped',
      choice_failed: 'The chosen result could not be applied',
    },
    failedTitle: (count) => `Failed (${count})`,
    openGame: (title) => `Open the sheet of ${title}`,
  },
  lists: {
    more: 'Manage',
    addGame: 'Add a game',
    empty: 'No game in this list yet.',
    search: 'Search both lists',
    searchPlaceholder: 'Part of a title',
    matches: (count, search) => (count === 1 ? `1 game matches "${search}"` : `${count} games match "${search}"`),
    searchDragOff: 'Drag and drop is off while searching: clear the search to change the ranks.',
    noGameMatches: (search) => `No game matches "${search}".`,
    addTitled: (title) => `Add "${title}"`,
    clearSearch: 'Clear search',
    noMatch: 'No game of this list matches the search.',
    finished: (count) => `Finished and abandoned (${count})`,
    coverAlt: (title) => `Cover of ${title}`,
    bannerAlt: (title) => `Banner of ${title}`,
    open: (title) => `Open ${title}`,
    missing: { platform: 'No platform', source: 'No source' },
    manageValues: 'Platforms, sources & genres',
    gotIt: 'Got it',
    gotItAction: (title) => `Move ${title} to Owned`,
    gotItMenu: (title) => `Source of ${title}`,
    noSourceYet: 'No source yet',
    movedToOwned: (title) => `${title} moved to the top of Owned. Open it to set its source.`,
    movedToOwnedUnranked: (title) => `${title} moved to Owned. Open it to set its source.`,
    movedToOwnedFrom: (title, source) => `${title} moved to the top of Owned, from ${source}.`,
    movedToOwnedUnrankedFrom: (title, source) => `${title} moved to Owned, from ${source}.`,
  },
  ranking: {
    columns: {
      position: '#',
      title: 'Title',
      owned: 'Owned',
      rank: 'Rank',
      metascore: 'Metascore',
      main: 'Main',
      mainExtra: 'Main + Extra',
    },
    ownedValue: { yes: 'Yes', no: 'No' },
    sort: {
      names: {
        position: 'rank',
        title: 'title',
        owned: 'owned',
        metascore: 'Metascore',
        hltbMain: 'Main',
        hltbMainExtra: 'Main + Extra',
      },
      notice: (column) => `Sorted by ${column}: your ranking and the podium are unchanged.`,
      back: 'Back to ranking',
      missing: (count, column) =>
        count === 1 ? `1 game without ${column}, shown last.` : `${count} games without ${column}, shown last.`,
    },
    showFinished: 'Show finished',
    finishedTitle: 'Finished and abandoned',
    podium: {
      label: 'Top 3',
      places: ['1st', '2nd', '3rd'],
      open: (place, title) => `${place}: open ${title}`,
      vacant: 'N/A',
      overall: (position) => `#${position} overall`,
      filtered: 'Your top 3 among the filtered games',
    },
    empty: 'No game to rank yet: add games in Lists.',
    noMatch: 'No game matches these filters.',
    count: (shown, total) => (shown === total ? `${total} games` : `${shown} of ${total} games`),
    filters: {
      label: 'Filters',
      metascoreMin: 'Metascore from',
      metascoreMax: 'Metascore to',
      search: 'Search in titles',
      noSource: 'No source',
      noPlatform: 'No platform',
      reset: 'Clear filters',
    },
  },
  values: {
    back: '← Back to Lists',
    names: { platforms: 'Platforms', sources: 'Sources', genres: 'Genres' },
    dragHint: 'Drag a value to change its place.',
    empty: 'No value yet.',
    newValue: (list) => `New value in ${list}`,
    add: 'Add',
    rename: 'Rename',
    renameLabel: (label) => `New name for ${label}`,
    renameAction: (label) => `Rename ${label}`,
    archive: 'Archive',
    archiveAction: (label) => `Archive ${label}`,
    unarchive: 'Unarchive',
    unarchiveAction: (label) => `Unarchive ${label}`,
    archivedTitle: (list, count) => `Archived ${list.toLowerCase()} (${count})`,
    added: (label) => `${label} added.`,
    renamed: (label) => `Renamed to ${label}.`,
    archivedDone: (label) => `${label} archived: the games that use it keep it.`,
    unarchivedDone: (label) => `${label} is offered again.`,
    nameRefused: {
      message: 'This name cannot be used.',
      action: 'Enter a name that no other value of the list has, archived ones included.',
    },
  },
  settings: {
    sections: { api: 'Access to the APIs', data: 'Data', about: 'About' },
    api: {
      intro: 'RAWG finds the games you add; IGDB completes a game on demand. Both need free access keys.',
      storage: (folder) =>
        `The keys are stored in clear (not encrypted) in the settings.json file of ${folder}. ` +
        'They are never written in a backup.',
      rawgKey: 'RAWG API key',
      igdbClientId: 'IGDB Client ID',
      igdbClientSecret: 'IGDB Client Secret',
      getRawgKey: 'Get a free RAWG key',
      twitchConsole: 'Open the Twitch developer console',
      igdbHint: 'IGDB uses a Twitch account: register an application in the Twitch developer console to get them.',
      test: (provider) => `Test ${provider}`,
      testing: 'Testing…',
      saveFirst: 'Save your changes first: the test uses the saved keys.',
      saved: 'Access keys saved.',
      result: {
        ok: (provider) => `${provider} accepted the keys.`,
        not_configured: (provider) => `${provider} is not set up: enter its keys, save, then test.`,
        invalid_credentials: (provider) => `${provider} refused the keys: check them, save, then test again.`,
        network_error: (provider) =>
          `${provider} could not be reached: check your internet connection, then test again.`,
        unexpected_response: (provider) =>
          `${provider} gave an answer NextGame does not understand: try again later.`,
      },
      damaged: {
        message: 'Your settings file is damaged: the access keys could not be read.',
        action: 'Enter your keys again and save them: this replaces the damaged file.',
      },
    },
    data: {
      export: 'Export…',
      exportHint: 'Saves all your games and lists to a file of your choice.',
      exported: (path) => `Library exported to ${path}.`,
      import: 'Import…',
      importHint: 'Replaces your whole library with the content of a backup file.',
      importConfirm: {
        title: 'Import a backup?',
        message: 'All your current data will be replaced. An automatic backup will be made first.',
        confirm: 'Choose the file',
      },
      importRefused: {
        message: 'This file cannot be imported. Nothing was changed.',
        action: 'Choose a backup exported by NextGame. The details below say what is wrong with this one.',
      },
      autoBackups: 'Automatic backups',
      autoBackupsIntro: 'Made before each import, restore or filling of missing metadata. The 30 most recent are kept.',
      noAutoBackup: 'No automatic backup yet: one is made before each import or restore.',
      columns: { date: 'Date', games: 'Games', size: 'Size', action: 'Action' },
      unreadable: (problem) => `Cannot be restored: ${problem}`,
      restore: 'Restore',
      restoreAction: (date) => `Restore the backup of ${date}`,
      restoreConfirm: {
        title: 'Restore this backup?',
        message: (date) =>
          `All your current data will be replaced by the backup of ${date}. An automatic backup will be made first.`,
        confirm: 'Restore',
      },
      restoreRefused: {
        message: 'This backup cannot be restored. Nothing was changed.',
        action: 'Choose another backup. The details below say what is wrong with this one.',
      },
      replaced: (autoBackup) => `Library replaced. Your previous data is in the automatic backup ${autoBackup}.`,
    },
    about: {
      intro: 'NextGame keeps and ranks your backlog of video games.',
      version: (version) => `Version ${version}`,
    },
    updates: {
      checkAtStartup: 'Check for updates when NextGame starts',
      check: 'Check for updates',
      checking: 'Checking…',
      upToDate: (version) => `NextGame ${version} is up to date.`,
      available: (version) => `NextGame ${version} is available.`,
      whatsNew: "What's new",
      install: 'Install and restart',
      installConfirm: {
        title: (version) => `Install NextGame ${version}?`,
        message: (version) =>
          `NextGame will make an automatic backup of your library, download version ${version}, then restart.`,
        confirm: 'Install and restart',
      },
      downloading: (version, percent) =>
        percent === null ? `Downloading NextGame ${version}…` : `Downloading NextGame ${version}… ${percent}%`,
      installing: (version) => `Installing NextGame ${version}…`,
      releasesPage: 'Open the releases page',
      damaged: {
        message: 'Your settings file is damaged: NextGame could not read whether to check for updates when it starts.',
        action: 'Tick or untick "Check for updates when NextGame starts" in Settings: this replaces the damaged setting.',
      },
      foundAtStartup: (version) => `NextGame ${version} is available.`,
      openSettings: 'See it in Settings',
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
    duplicateGame: (title, by) =>
      by === 'title'
        ? {
            message: `${title} is already in your lists.`,
            action: 'Open it from the Lists page to change it, or give this game another title if it is a different one.',
          }
        : {
            message: `${title} is already in your lists, with the same ${by === 'rawgId' ? 'RAWG' : 'IGDB'} id.`,
            action: 'Open it from the Lists page to change it. If this is a different game, pick another result, or clear the id of this one.',
          },
    notFound: {
      message: 'This item no longer exists.',
      action: 'It may have been removed in the meantime: check the current data, then try again.',
    },
    unexpected: {
      message: 'Something went wrong.',
      action: 'Try again. If it happens again, restart NextGame.',
    },
    update: {
      check: {
        message: 'NextGame could not look for a newer version.',
        action:
          'Check your internet connection, then click "Check for updates" in Settings. You can also download the latest version from the releases page.',
      },
      install: {
        message: 'The newer version could not be installed. NextGame was not changed.',
        action: 'Try again later, or download the version from the releases page and install it over this one.',
      },
      refused: {
        message: 'The downloaded installer was refused: it is not signed for NextGame. Nothing was installed.',
        action: 'Try again later. If it happens again, do not install this version: report the problem on the GitHub page of NextGame.',
      },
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
