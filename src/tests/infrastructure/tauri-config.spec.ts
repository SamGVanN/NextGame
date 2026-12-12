/*
 * Tauri wiring tests: what the Rust side and its configuration must keep true for the backups.
 * They read the files: the behaviour itself is tested by `cargo test` and in the acceptance
 * guide of phase 09.
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { DB_URL } from '../../infrastructure/database/connection';

function read(path: string): string {
  return readFileSync(new URL(`../../../src-tauri/${path}`, import.meta.url), 'utf8');
}

const CONFIG = JSON.parse(read('tauri.conf.json'));
const CAPABILITIES = JSON.parse(read('capabilities/default.json'));
const MAIN_RS = read('src/main.rs');
const BACKUP_RS = read('src/pre_migration_backup.rs');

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
  const permissions: (string | { identifier: string; allow?: { path: string }[] })[] = CAPABILITIES.permissions;

  it('apply to the main window', () => {
    expect(CAPABILITIES.windows).toEqual([CONFIG.app.windows[0].label]);
  });

  it('open no folder of the disk but the backups folder', () => {
    const scopes = permissions.filter((permission) => typeof permission !== 'string');
    expect(scopes).toEqual([
      { identifier: 'fs:scope', allow: [{ path: '$APPDATA/backups' }, { path: '$APPDATA/backups/**' }] },
    ]);
    expect(permissions.filter((permission) => typeof permission === 'string' && permission.startsWith('fs:'))).toEqual([
      'fs:allow-exists',
      'fs:allow-mkdir',
      'fs:allow-read-dir',
      'fs:allow-stat',
      'fs:allow-read-text-file',
      'fs:allow-write-text-file',
      'fs:allow-remove',
    ]);
  });
});
