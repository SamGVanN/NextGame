/*
 * TauriSqlDriver tests
 * The plugin and invoke are replaced: what is tested is the translation between the plugin's
 * shapes and sqlite-proxy's. The real plugin is exercised in `npm run tauri dev` (phase 02 LOG).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const plugin = vi.hoisted(() => ({
  load: vi.fn(),
  execute: vi.fn(),
  select: vi.fn(),
  invoke: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-sql', () => ({
  default: { load: plugin.load },
}));
vi.mock('@tauri-apps/api/core', () => ({ invoke: plugin.invoke }));

import { createTauriSqlDriver } from '../../infrastructure/database/TauriSqlDriver';

beforeEach(() => {
  vi.resetAllMocks();
  plugin.load.mockResolvedValue({ execute: plugin.execute, select: plugin.select });
});

describe('createTauriSqlDriver', () => {
  it('loads the database once, which applies the migrations', async () => {
    await createTauriSqlDriver('sqlite:test.db');
    expect(plugin.load).toHaveBeenCalledExactlyOnceWith('sqlite:test.db');
  });

  it('runs a write with execute and returns no rows', async () => {
    const driver = await createTauriSqlDriver('sqlite:test.db');
    expect(await driver.query('DELETE FROM games WHERE id = ?', ['g1'], 'run')).toEqual([]);
    expect(plugin.execute).toHaveBeenCalledWith('DELETE FROM games WHERE id = ?', ['g1']);
    expect(plugin.select).not.toHaveBeenCalled();
  });

  it.each(['all', 'get', 'values'] as const)('turns %s rows into arrays in column order', async (method) => {
    plugin.select.mockResolvedValue([
      { id: 'p1', label: 'PC', archived: 0, sort_order: 0 },
      { id: 'p2', label: 'Switch', archived: 1, sort_order: 1 },
    ]);
    const driver = await createTauriSqlDriver('sqlite:test.db');
    const rows = await driver.query('SELECT id, label, archived, sort_order FROM platforms', [], method);
    expect(rows).toEqual([
      ['p1', 'PC', 0, 0],
      ['p2', 'Switch', 1, 1],
    ]);
  });

  it('sends a batch to the run_batch command with the database it loaded', async () => {
    const driver = await createTauriSqlDriver('sqlite:test.db');
    const statements = [{ sql: 'DELETE FROM games', params: [] }];
    await driver.runBatch(statements);
    expect(plugin.invoke).toHaveBeenCalledExactlyOnceWith('run_batch', { db: 'sqlite:test.db', statements });
  });

  it('lets a failed batch reject, never swallowing the error', async () => {
    plugin.invoke.mockRejectedValue('Statement 1 failed, nothing was saved: FOREIGN KEY constraint failed');
    const driver = await createTauriSqlDriver('sqlite:test.db');
    await expect(driver.runBatch([{ sql: 'x', params: [] }])).rejects.toMatch(/nothing was saved/);
  });
});
