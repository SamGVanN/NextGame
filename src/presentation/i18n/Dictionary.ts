/*
 * Dictionary
 * Every text the interface shows. V1 has only the English dictionary (en.ts); the French one
 * planned after V1 will be another object of this type, without touching the components.
 * Logs never go through it: they stay in English.
 */

import type { ReferenceListName } from '../../application/dependencies';
import type { SortKey } from '../../application/dto/rankingSort.dto';
import type { ConnectionTestResult } from '../../application/use-cases/testProviderConnection.useCase';
import type { SameGameField } from '../../domain/errors/DuplicateGameError';
import type { MetadataProviderId } from '../../domain/types/GameMetadata';
import type { GameMode } from '../../domain/value-objects/GameMode';
import type { PlayStatus } from '../../domain/value-objects/PlayStatus';
import type { ReleaseState } from '../../domain/value-objects/ReleaseState';

/**
 * A message shown to the user when something fails: what happened, and what to do
 * @interface
 */
interface ErrorText {
  message: string;
  action: string;
}

/**
 * The texts of the interface
 * @interface
 */
interface Dictionary {
  app: {
    name: string;
    loading: string;
    /** The page runs in a plain browser, without the Tauri plugins */
    outsideDesktop: ErrorText;
    /** The database or a plugin could not be opened */
    startupFailed: ErrorText;
  };
  nav: {
    label: string;
    lists: string;
    ranking: string;
    settings: string;
  };
  pages: {
    lists: { title: string; intro: string };
    values: { title: string; intro: string };
    ranking: { title: string; intro: string };
    settings: { title: string; intro: string };
  };
  common: {
    close: string;
    dismiss: string;
    details: string;
    noSelection: string;
    /** Accessible name of the search field of a multiple-choice list */
    searchChoices: (label: string) => string;
    searchPlaceholder: string;
    /** No choice of a multiple-choice list matches the search */
    noMatch: string;
    notifications: string;
    cancel: string;
    save: string;
    /** An empty value in a card or a table */
    notSet: string;
    /** An archived entry of a list, still used by a game */
    archived: (label: string) => string;
    /** A field still to fill in, shown under it in the sheet */
    notSetYet: string;
  };
  format: {
    /** A duration in hours, already formatted */
    hours: (value: string) => string;
  };
  /** Labels of the fields of a game */
  fields: {
    title: string;
    list: string;
    platform: string;
    source: string;
    genres: string;
    gameModes: string;
    status: string;
    releaseState: string;
    metascore: string;
    hltbMain: string;
    hltbMainExtra: string;
    hltbCompletionist: string;
    rating: string;
    timePlayed: string;
    notes: string;
    coverUrl: string;
    bannerUrl: string;
    releaseDate: string;
    rawgId: string;
    igdbId: string;
    manualRank: string;
  };
  /** The two lists of games */
  gameLists: { owned: string; wishlist: string };
  gameSheet: {
    addTitle: string;
    editTitle: (title: string) => string;
    sections: { game: string; verdict: string; durations: string; externalData: string };
    /** The Metascore tile beside the title, which opens the Metacritic search for the title */
    metascore: { value: (score: number) => string; none: string; search: (label: string) => string };
    hoursUnit: string;
    durationsHint: string;
    /** Opens the HowLongToBeat search for the title in the browser */
    searchHltb: string;
    sourceNeedsOwned: string;
    required: string;
    /** The title, RAWG id or IGDB id is the one of another game of the library, given as stored */
    sameGame: (title: string, by: SameGameField) => string;
    added: (title: string) => string;
    saved: string;
    delete: string;
    deleteConfirm: { title: string; message: (title: string) => string; confirm: string };
    deleted: (title: string) => string;
  };
  addGame: {
    intro: string;
    search: string;
    byHand: string;
    /** The typed title is the one of a game already in the library, given as stored */
    alreadyThere: (title: string) => string;
  };
  metadata: {
    searchRawg: string;
    searchIgdb: string;
    searching: string;
    saveFirst: string;
    dataFrom: string;
    pickerTitle: (provider: string) => string;
    pickerIntro: (title: string) => string;
    noResult: (provider: string, title: string) => string;
    choose: string;
    released: (date: string) => string;
    reviewTitle: (provider: string, title: string) => string;
    reviewIntro: string;
    columns: { field: string; current: string; proposed: string; action: string };
    fill: string;
    replace: string;
    same: string;
    apply: string;
    applied: string;
    nothingNew: string;
  };
  /** The filling of missing metadata from the Lists page: its menu, its queue of choices, its report */
  fill: {
    /** A choice of the "Manage" menu of the Lists page */
    fromProvider: (provider: string) => string;
    progress: (provider: string, done: number, total: number) => string;
    starting: (provider: string) => string;
    stop: string;
    stopping: string;
    nothingToFill: (provider: string) => string;
    queueTitle: (provider: string, position: number, total: number) => string;
    queueIntro: (title: string) => string;
    queueShortcuts: string;
    chooseNumber: (n: number, title: string) => string;
    /** A result that is another game of the library: it cannot be chosen */
    takenBy: (title: string) => string;
    skip: string;
    stopChoosing: string;
    reportTitle: (provider: string) => string;
    completed: (count: number) => string;
    unchanged: (count: number) => string;
    stopped: string;
    interrupted: string;
    backup: (name: string) => string;
    completedList: string;
    toDoTitle: (count: number) => string;
    toDoIntro: string;
    reasons: Record<'no_result' | 'id_not_found' | 'all_in_library', (provider: string) => string> &
      Record<'skipped' | 'not_reviewed' | 'choice_failed', string> & {
        /** The result found is a game already in the library, under this title */
        in_library: (provider: string, title: string) => string;
      };
    failedTitle: (count: number) => string;
    openGame: (title: string) => string;
  };
  lists: {
    /** The "Manage" menu of the Lists page: the metadata fill and the lists of values */
    more: string;
    addGame: string;
    empty: string;
    /** The search in the titles of both lists */
    search: string;
    searchPlaceholder: string;
    /** The banner while a search is typed: the games kept, and why the drag and drop stops */
    matches: (count: number, search: string) => string;
    searchDragOff: string;
    /** The banner when no game of either list matches, with the addition of that title */
    noGameMatches: (search: string) => string;
    addTitled: (title: string) => string;
    clearSearch: string;
    noMatch: string;
    finished: (count: number) => string;
    coverAlt: (title: string) => string;
    bannerAlt: (title: string) => string;
    open: (title: string) => string;
    /** The rank of a card that can move: a click opens a field to type the new rank */
    changeRank: (title: string, rank: number) => string;
    changeRankHint: string;
    newRank: (title: string, count: number) => string;
    /** Marks of a card whose platform, or source for an owned game, is still to fill in */
    missing: { platform: string; source: string };
    /** The link to the page of the lists of values */
    manageValues: string;
    /** The button of a wish-list card that moves the game to the owned games */
    gotIt: string;
    gotItAction: (title: string) => string;
    /** The menu of « Got it »: the source of the game, or none yet */
    gotItMenu: (title: string) => string;
    noSourceYet: string;
    movedToOwned: (title: string) => string;
    /** Same, for a finished or abandoned game, which has no rank */
    movedToOwnedUnranked: (title: string) => string;
    /** Same two, when the source was chosen in the menu */
    movedToOwnedFrom: (title: string, source: string) => string;
    movedToOwnedUnrankedFrom: (title: string, source: string) => string;
  };
  ranking: {
    columns: {
      /** The place of the row in the table as shown, filtered and sorted */
      position: string;
      title: string;
      owned: string;
      /** The position in the whole ranking */
      rank: string;
      metascore: string;
      main: string;
      mainExtra: string;
    };
    /** What the icon of the Owned column says to a screen reader */
    ownedValue: { yes: string; no: string };
    /** The sort of the table by a column: a display sort, the ranking does not change */
    sort: {
      /** Each column as the notice names it: "Sorted by …" */
      names: Record<SortKey, string>;
      /** Above the table while it is not in ranking order */
      notice: (column: string) => string;
      /** Back to the ranking order */
      back: string;
      /** The games of the view without the value of the column, which come last */
      missing: (count: number, column: string) => string;
    };
    showFinished: string;
    finishedTitle: string;
    /** The top 3 of the view, above the filters */
    podium: {
      label: string;
      /** The three places, from the first */
      places: readonly [string, string, string];
      open: (place: string, title: string) => string;
      /** A place no game takes: fewer than three games in the view */
      vacant: string;
      /** The position in the whole ranking, shown when filters are active */
      overall: (position: number) => string;
      /** Under the podium when filters are active: it follows them, in ranking order */
      filtered: string;
    };
    empty: string;
    noMatch: string;
    count: (shown: number, total: number) => string;
    filters: {
      label: string;
      metascoreMin: string;
      metascoreMax: string;
      search: string;
      ownedOnly: string;
      noSource: string;
      noPlatform: string;
      reset: string;
    };
  };
  /** The page of the lists of values (platforms, sources, genres), reached from Lists */
  values: {
    back: string;
    names: Record<ReferenceListName, string>;
    dragHint: string;
    empty: string;
    newValue: (list: string) => string;
    add: string;
    rename: string;
    renameLabel: (label: string) => string;
    renameAction: (label: string) => string;
    archive: string;
    archiveAction: (label: string) => string;
    unarchive: string;
    unarchiveAction: (label: string) => string;
    archivedTitle: (list: string, count: number) => string;
    added: (label: string) => string;
    renamed: (label: string) => string;
    archivedDone: (label: string) => string;
    unarchivedDone: (label: string) => string;
    /** The label typed is empty, or another entry of the list has it */
    nameRefused: ErrorText;
  };
  settings: {
    sections: { api: string; data: string; about: string };
    api: {
      intro: string;
      storage: (folder: string) => string;
      rawgKey: string;
      igdbClientId: string;
      igdbClientSecret: string;
      getRawgKey: string;
      twitchConsole: string;
      igdbHint: string;
      test: (provider: string) => string;
      testing: string;
      saveFirst: string;
      saved: string;
      result: Record<ConnectionTestResult['status'], (provider: string) => string>;
      /** The settings file could not be read */
      damaged: ErrorText;
    };
    data: {
      export: string;
      exportHint: string;
      exported: (path: string) => string;
      import: string;
      importHint: string;
      importConfirm: { title: string; message: string; confirm: string };
      /** The chosen file is not a valid backup */
      importRefused: ErrorText;
      autoBackups: string;
      autoBackupsIntro: string;
      noAutoBackup: string;
      columns: { date: string; games: string; size: string; action: string };
      unreadable: (problem: string) => string;
      restore: string;
      restoreAction: (date: string) => string;
      restoreConfirm: { title: string; message: (date: string) => string; confirm: string };
      /** The automatic backup turned out to be invalid */
      restoreRefused: ErrorText;
      replaced: (autoBackup: string) => string;
    };
    about: { intro: string; version: (version: string) => string };
    /** Newer versions, from the GitHub releases of the project (plan 13) */
    updates: {
      checkAtStartup: string;
      check: string;
      checking: string;
      upToDate: (version: string) => string;
      available: (version: string) => string;
      /** Opens the release page of the version */
      whatsNew: string;
      install: string;
      installConfirm: { title: (version: string) => string; message: (version: string) => string; confirm: string };
      /** percent is null when the size of the download is unknown */
      downloading: (version: string, percent: number | null) => string;
      installing: (version: string) => string;
      /** Opens the page where every version can be downloaded by hand */
      releasesPage: string;
      /** The preferences could not be read from the settings file */
      damaged: ErrorText;
      /** Found by the search at the start of the application */
      foundAtStartup: (version: string) => string;
      /** The link of that message, to Settings */
      openSettings: string;
    };
  };
  errors: {
    provider: Record<'not_configured' | 'invalid_credentials' | 'network_error' | 'unexpected_response', (provider: string) => ErrorText>;
    validation: ErrorText;
    /** A game would get the title, RAWG id or IGDB id of a game already in the library, given as stored */
    duplicateGame: (title: string, by: SameGameField) => ErrorText;
    notFound: ErrorText;
    unexpected: ErrorText;
    /** The search for a newer version, its installation, or an installer refused for its signature */
    update: Record<'check' | 'install' | 'refused', ErrorText>;
  };
  providers: Record<MetadataProviderId, string>;
  playStatus: Record<PlayStatus, string>;
  releaseState: Record<ReleaseState, string>;
  gameMode: Record<GameMode, string>;
}

export type { Dictionary, ErrorText };
