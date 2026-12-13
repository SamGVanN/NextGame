/*
 * Dictionary
 * Every text the interface shows. V1 has only the English dictionary (en.ts); the French one
 * planned after V1 will be another object of this type, without touching the components.
 * Logs never go through it: they stay in English.
 */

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
    ranking: { title: string; intro: string };
    settings: { title: string; intro: string };
  };
  common: {
    close: string;
    dismiss: string;
    details: string;
    noSelection: string;
    selected: (count: number) => string;
    notifications: string;
    cancel: string;
    save: string;
    /** An empty value in a card or a table */
    notSet: string;
    /** An archived entry of a list, still used by a game */
    archived: (label: string) => string;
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
    sections: { game: string; progress: string; verdict: string; durations: string; metadata: string };
    hoursUnit: string;
    durationsHint: string;
    sourceNeedsOwned: string;
    required: string;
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
  lists: {
    addGame: string;
    empty: string;
    dragHint: string;
    finished: (count: number) => string;
    coverAlt: (title: string) => string;
    open: (title: string) => string;
  };
  ranking: {
    columns: {
      position: string;
      filteredPosition: string;
      title: string;
      manualRank: string;
      metascore: string;
      main: string;
      mainExtra: string;
    };
    showFinished: string;
    finishedTitle: string;
    empty: string;
    noMatch: string;
    count: (shown: number, total: number) => string;
    filters: {
      label: string;
      metascoreMin: string;
      metascoreMax: string;
      search: string;
      noSource: string;
      reset: string;
    };
  };
  errors: {
    provider: Record<'not_configured' | 'invalid_credentials' | 'network_error' | 'unexpected_response', (provider: string) => ErrorText>;
    validation: ErrorText;
    notFound: ErrorText;
    unexpected: ErrorText;
  };
  providers: Record<MetadataProviderId, string>;
  playStatus: Record<PlayStatus, string>;
  releaseState: Record<ReleaseState, string>;
  gameMode: Record<GameMode, string>;
}

export type { Dictionary, ErrorText };
