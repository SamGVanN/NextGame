/*
 * Tauri wiring tests: what the Rust side and its configuration must keep true for the backups
 * and the metadata APIs.
 * They read the files: the behaviour itself is tested by `cargo test` and in the acceptance
 * guide of phase 09.
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { DB_URL } from '../../infrastructure/database/connection';
import {
  EXTERNAL_LINKS,
  HLTB_SEARCH_SCOPE,
  METACRITIC_SEARCH_SCOPE,
  RELEASES_PAGE,
  RELEASE_NOTES_SCOPE,
  releaseNotesUrl,
} from '../../presentation/links';

function read(path: string): string {
  return readFileSync(new URL(`../../../src-tauri/${path}`, import.meta.url), 'utf8');
}

const CONFIG = JSON.parse(read('tauri.conf.json'));
const UPDATER_BUILD_CONFIG = JSON.parse(read('tauri.updater.conf.json'));
const CAPABILITIES = JSON.parse(read('capabilities/default.json'));
const MAIN_RS = read('src/main.rs');
const BACKUP_RS = read('src/pre_migration_backup.rs');

describe('drag and drop in the main window', () => {
  // On Windows, the native drop handler of the webview (files dropped on the window) swallows the
  // HTML5 drag and drop that SortableJS uses: the lists could not be reordered (phase 09, R07-2)
  it('leaves the drag and drop to the page: the native file drop handler is off', () => {
    expect(CONFIG.app.windows[0]).toMatchObject({ dragDropEnabled: false });
  });

  it('builds the window from that config', () => {
    expect(MAIN_RS).toContain('WebviewWindowBuilder::from_config(&handle, &app.config().app.windows[0])');
  });
});

describe('dev server', () => {
  // Vite watched src-tauri/target too: once it held thousands of build files, `npm run dev` and
  // `npm run tauri dev` answered 500 (SSR transport invoke timed out) (phase 09, A4)
  it('does not watch the Rust folder', () => {
    const viteConfig = readFileSync(new URL('../../../vite.config.ts', import.meta.url), 'utf8');
    expect(viteConfig).toMatch(/server:\s*\{\s*watch:\s*\{[^}]*ignored:\s*\[\s*'\*\*\/src-tauri\/\*\*'\s*\]/);
  });
});

describe('copy of the database before pending migrations', () => {
  it('runs before the main window exists: the config does not create it', () => {
    expect(CONFIG.app.windows).toHaveLength(1);
    expect(CONFIG.app.windows[0]).toMatchObject({ label: 'main', create: false });
  });

  it('creates the main window in setup only after the copy', () => {
    const copy = MAIN_RS.indexOf('match protect_database(&handle)');
    const window = MAIN_RS.indexOf('WebviewWindowBuilder::from_config');
    expect(copy).toBeGreaterThan(-1);
    expect(window).toBeGreaterThan(copy);
  });

  it('copies the database file the webview opens', () => {
    expect(BACKUP_RS).toContain(`pub const DB_FILE: &str = "${DB_URL.replace('sqlite:', '')}";`);
  });

  it('writes the copy in the folder of the automatic backups', () => {
    // FsBackupStorage writes in <appDataDir>/backups (fs-backup.spec.ts)
    expect(BACKUP_RS).toContain('pub const BACKUPS_DIR: &str = "backups";');
    expect(MAIN_RS).toMatch(/app_data_dir\(\)[^;]*\.join\(pre_migration_backup::BACKUPS_DIR\)/);
  });
});

describe('capabilities', () => {
  type Scoped = { identifier: string; allow?: ({ path: string } | { url: string })[] };
  const permissions: (string | Scoped)[] = CAPABILITIES.permissions;
  const scoped = (prefix: string) =>
    permissions.filter((permission): permission is Scoped => typeof permission !== 'string' && permission.identifier.startsWith(prefix));
  const named = (prefix: string) =>
    permissions.filter((permission) => typeof permission === 'string' && permission.startsWith(prefix));

  it('apply to the main window', () => {
    expect(CAPABILITIES.windows).toEqual([CONFIG.app.windows[0].label]);
  });

  it('grant scopes to the file system, HTTP and the opener only', () => {
    const identifiers = permissions.flatMap((permission) => (typeof permission === 'string' ? [] : [permission.identifier]));
    expect(identifiers).toEqual(['fs:scope', 'http:default', 'opener:allow-open-url']);
  });

  it('open no folder of the disk but the backups folder', () => {
    expect(scoped('fs:')).toEqual([
      { identifier: 'fs:scope', allow: [{ path: '$APPDATA/backups' }, { path: '$APPDATA/backups/**' }] },
    ]);
    expect(named('fs:')).toEqual([
      'fs:allow-exists',
      'fs:allow-mkdir',
      'fs:allow-read-dir',
      'fs:allow-stat',
      'fs:allow-read-text-file',
      'fs:allow-write-text-file',
      'fs:allow-remove',
    ]);
  });

  it('let HTTP requests reach the metadata APIs only', () => {
    expect(scoped('http:')).toEqual([
      {
        identifier: 'http:default',
        allow: [
          { url: 'https://api.rawg.io/api/*' },
          { url: 'https://id.twitch.tv/oauth2/token' },
          { url: 'https://api.igdb.com/v4/*' },
        ],
      },
    ]);
    expect(named('http:')).toEqual([]);
  });

  it('let the settings store be loaded, read, written and saved, nothing more', () => {
    expect(named('store:')).toEqual(['store:allow-load', 'store:allow-get', 'store:allow-set', 'store:allow-save']);
  });

  it('let the browser open the pages the interface links to, and no other', () => {
    // RAWG home (the link its terms require), its API key page, the Twitch console for IGDB, and
    // the HowLongToBeat search of a title (its durations are copied by hand), and the Metacritic
    // search of a title (the reviews behind the Metascore)
    expect(scoped('opener:')).toEqual([
      {
        identifier: 'opener:allow-open-url',
        allow: [...EXTERNAL_LINKS.slice(0, 3), HLTB_SEARCH_SCOPE, METACRITIC_SEARCH_SCOPE, RELEASES_PAGE, RELEASE_NOTES_SCOPE].map((url) => ({ url })),
      },
    ]);
    expect(EXTERNAL_LINKS).toEqual([
      'https://rawg.io/',
      'https://rawg.io/apidocs',
      'https://dev.twitch.tv/console',
      'https://github.com/SamGVanN/NextGame/releases',
    ]);
    expect(HLTB_SEARCH_SCOPE).toBe('https://howlongtobeat.com/?q=*');
    expect(METACRITIC_SEARCH_SCOPE).toBe('https://www.metacritic.com/search/*');
    // The release page of a version, which the "What's new" link opens
    expect(RELEASE_NOTES_SCOPE).toBe('https://github.com/SamGVanN/NextGame/releases/tag/v*');
    expect(releaseNotesUrl('0.4.0')).toBe('https://github.com/SamGVanN/NextGame/releases/tag/v0.4.0');
    expect(named('opener:')).toEqual([]);
  });

  it('register the HTTP, store and opener plugins', () => {
    expect(MAIN_RS).toContain('.plugin(tauri_plugin_http::init())');
    expect(MAIN_RS).toContain('.plugin(tauri_plugin_store::Builder::new().build())');
    expect(MAIN_RS).toContain('tauri_plugin_opener::Builder::new()');
  });

  it('let the interface look for an update, install it and restart, nothing more', () => {
    expect(named('updater:')).toEqual(['updater:allow-check', 'updater:allow-download-and-install']);
    expect(named('process:')).toEqual(['process:allow-restart']);
  });

  it('register the updater and process plugins', () => {
    expect(MAIN_RS).toContain('.plugin(tauri_plugin_updater::Builder::new().build())');
    expect(MAIN_RS).toContain('.plugin(tauri_plugin_process::init())');
  });

  it('do not let the opener open links on its own: a failure would not be shown', () => {
    expect(MAIN_RS).toMatch(/tauri_plugin_opener::Builder::new\(\)\s*\.open_js_links_on_click\(false\)/);
  });
});

describe('updates from the GitHub releases (plan 13)', () => {
  const updater = CONFIG.plugins.updater;

  it('checks the installers with the public key of NextGame, never a private one', () => {
    // The content of nextgame.key.pub (development.md, "Clé de signature des mises à jour"): base64
    // of a minisign public key, whose private key is only in the secrets of the repository
    const key = Buffer.from(updater.pubkey, 'base64').toString('utf8').split('\n');
    expect(key[0]).toBe('untrusted comment: minisign public key: 5A49D22FB21460AF');
    expect(Buffer.from(key[1]!, 'base64')).toHaveLength(42);
    expect(key[1]!.startsWith('RW')).toBe(true);
  });

  it('reads latest.json from the latest published release only', () => {
    // GitHub serves releases/latest from the latest release that is neither a draft nor a prerelease
    expect(updater.endpoints).toEqual([`${RELEASES_PAGE}/latest/download/latest.json`]);
  });

  it('refuses an installer whose signature does not name the version announced, and never goes back', () => {
    expect(updater.requireSignedVersion).toBe(true);
    expect(updater.allowDowngrades).toBeUndefined();
    expect(Object.keys(updater).filter((key) => key.startsWith('dangerous'))).toEqual([]);
  });

  it('installs on Windows without asking anything more than the confirmation of NextGame', () => {
    expect(updater.windows).toEqual({ installMode: 'passive' });
  });

  it('signs the installers in the release workflow only: a local build needs no private key', () => {
    expect(CONFIG.bundle.createUpdaterArtifacts).toBeUndefined();
    expect(UPDATER_BUILD_CONFIG).toMatchObject({ bundle: { createUpdaterArtifacts: true } });
  });
});
