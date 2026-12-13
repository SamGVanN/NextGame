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
