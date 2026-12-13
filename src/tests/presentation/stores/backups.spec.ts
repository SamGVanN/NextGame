/*
 * Backups store: export to a chosen file, import and restore after the confirmation of the page,
 * and the list of automatic backups
 */

import { describe, it, expect, vi } from 'vitest';
import { autoBackupName } from '../../../application/services/autoBackup.service';
import { EN } from '../../../presentation/i18n/en';
import { createBackupsStore, exportFileName } from '../../../presentation/stores/backups.svelte';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { NOW, collection, storedGame } from '../../application/testDependencies';
import { startTestApplication } from '../startedApp';

/** The name of the automatic backup made at NOW */
const AUTO_AT_NOW = autoBackupName(NOW);

function setup() {
  const started = startTestApplication(collection());
  const notifications = createNotifications({ logger: started.logger, t: EN });
  const reload = vi.fn(async () => undefined);
  const backups = createBackupsStore({
    useCases: started.app.useCases,
    files: started.files,
    notifications,
    t: EN,
    reload,
    now: () => NOW,
  });
  return { ...started, notifications, reload, backups };
}

describe('backups store', () => {
  it('proposes a dated name for an export, in local time', () => {
    expect(exportFileName(new Date(2026, 0, 5, 23, 59))).toBe('nextgame-export-2026-01-05.json');
  });

  it('exports the library to the chosen file and says where', async () => {
    const { backups, files, deps, notifications } = setup();
    files.willSaveTo('C:/Users/me/Desktop/export.json');
    await expect(backups.exportLibrary()).resolves.toBe(true);
    expect(files.proposedNames).toEqual([exportFileName(NOW)]);
    expect(deps.backupFile.written('C:/Users/me/Desktop/export.json')?.games).toHaveLength(6);
    expect(notifications.toasts[0]?.message).toBe(EN.settings.data.exported('C:/Users/me/Desktop/export.json'));
  });

  it('does nothing when the user cancels the export', async () => {
    const { backups, notifications } = setup();
    await expect(backups.exportLibrary()).resolves.toBe(false);
    expect(notifications.toasts).toEqual([]);
  });

  it('shows a failed export', async () => {
    const { backups, files, deps, notifications } = setup();
    files.willSaveTo('C:/locked/export.json');
    deps.backupFile.failNextWrite(new Error('Access denied'));
    await expect(backups.exportLibrary()).resolves.toBe(false);
    expect(notifications.toasts[0]).toMatchObject({ tone: 'error', detail: 'Access denied' });
  });

  it('shows a dialog that cannot open', async () => {
    const { backups, files, notifications } = setup();
    const unavailable = async (): Promise<string | null> => {
      throw new Error('dialog unavailable');
    };
    files.chooseSaveLocation = unavailable;
    files.chooseFileToOpen = unavailable;
    await expect(backups.exportLibrary()).resolves.toBe(false);
    await expect(backups.importLibrary()).resolves.toBe(false);
    expect(notifications.toasts.map((toast) => toast.detail)).toEqual(['dialog unavailable', 'dialog unavailable']);
  });

  it('lists the automatic backups, newest first', async () => {
    const { backups, deps } = setup();
    expect(backups.autoBackups).toBeNull();
    await deps.backups.write('auto_2026-01-01T10-00-00.json', await deps.snapshots.readAll());
    await deps.backups.write('auto_2026-02-01T10-00-00.json', await deps.snapshots.readAll());
    await expect(backups.refresh()).resolves.toBe(true);
    expect(backups.autoBackups?.map((backup) => [backup.name, backup.gameCount])).toEqual([
      ['auto_2026-02-01T10-00-00.json', 6],
      ['auto_2026-01-01T10-00-00.json', 6],
    ]);
  });

  it('shows a failed read of the list', async () => {
    const { backups, deps, notifications } = setup();
    deps.backups.list = async () => {
      throw new Error('Cannot read the folder');
    };
    await expect(backups.refresh()).resolves.toBe(false);
    expect(backups.autoBackups).toBeNull();
    expect(notifications.toasts[0]?.detail).toBe('Cannot read the folder');
  });

  it('imports the chosen file, names the automatic backup made before, and reads everything again', async () => {
    const { backups, files, deps, notifications, reload } = setup();
    const other = { ...(await deps.snapshots.readAll()), games: [storedGame(99)] };
    deps.backupFile.put('C:/backup.json', other);
    files.willOpen('C:/backup.json');
    await expect(backups.importLibrary()).resolves.toBe(true);
    expect(deps.games.all().map((game) => game.title)).toEqual(['Game 99']);
    expect(notifications.toasts[0]?.message).toBe(EN.settings.data.replaced(AUTO_AT_NOW));
    expect(reload).toHaveBeenCalledOnce();
    expect(backups.autoBackups?.map((backup) => [backup.name, backup.gameCount])).toEqual([[AUTO_AT_NOW, 6]]);
    expect(backups.busy).toBe(false);
  });

  it('is busy while the library is replaced', async () => {
    const { backups, files, deps, reload } = setup();
    let finishReload = () => {};
    reload.mockImplementationOnce(() => new Promise<undefined>((resolve) => (finishReload = () => resolve(undefined))));
    deps.backupFile.put('C:/backup.json', await deps.snapshots.readAll());
    files.willOpen('C:/backup.json');
    const running = backups.importLibrary();
    await vi.waitFor(() => expect(reload).toHaveBeenCalled());
    expect(backups.busy).toBe(true);
    finishReload();
    await running;
    expect(backups.busy).toBe(false);
  });

  it('does nothing when the user cancels the choice of the file to import', async () => {
    const { backups, files, deps, reload } = setup();
    await expect(backups.importLibrary()).resolves.toBe(false);
    expect(files.opens).toBe(1);
    expect(reload).not.toHaveBeenCalled();
    expect(deps.backups.names()).toEqual([]);
  });

  it('refuses an invalid file with the reason, logged as info, and changes nothing', async () => {
    const { backups, files, deps, notifications, logger } = setup();
    deps.backupFile.putInvalid('C:/broken.json', 'The file is not valid JSON: Unexpected end of input');
    files.willOpen('C:/broken.json');
    await expect(backups.importLibrary()).resolves.toBe(false);
    expect(notifications.toasts[0]).toMatchObject({
      tone: 'error',
      ...EN.settings.data.importRefused,
      detail: 'The file is not valid JSON: Unexpected end of input',
    });
    expect(logger.entries).toEqual([
      { level: 'info', message: 'ValidationError shown to the user: The file is not valid JSON: Unexpected end of input' },
    ]);
    expect(deps.games.all()).toHaveLength(6);
    expect(deps.backups.names()).toEqual([]);
  });

  it('restores an automatic backup after saving the current library in a new one', async () => {
    const { backups, deps, notifications, reload } = setup();
    const older = { ...(await deps.snapshots.readAll()), games: [storedGame(42)] };
    await deps.backups.write('auto_2026-01-01T10-00-00.json', older);
    await expect(backups.restore('auto_2026-01-01T10-00-00.json')).resolves.toBe(true);
    expect(deps.games.all().map((game) => game.title)).toEqual(['Game 42']);
    expect(deps.backups.names()).toEqual(['auto_2026-01-01T10-00-00.json', AUTO_AT_NOW]);
    expect(notifications.toasts[0]?.message).toBe(EN.settings.data.replaced(AUTO_AT_NOW));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('refuses an automatic backup that turned out to be invalid, with its own text', async () => {
    const { backups, deps, notifications } = setup();
    deps.backups.putInvalid('auto_2026-01-01T10-00-00.json', 'data.games: Required');
    await expect(backups.restore('auto_2026-01-01T10-00-00.json')).resolves.toBe(false);
    expect(notifications.toasts[0]).toMatchObject({ ...EN.settings.data.restoreRefused, detail: 'data.games: Required' });
    expect(deps.games.all()).toHaveLength(6);
  });
});
