/*
 * Backups
 * Export, import and the automatic backups, for the settings page. An import or a restore
 * replaces the whole library: the use case saves it first, then the whole interface reads the
 * library again.
 */

import type { UseCases } from '../../application/createUseCases';
import type { FileDialog } from '../../application/ports/FileDialog';
import type { AutoBackupSummary } from '../../application/use-cases/listAutoBackups.useCase';
import type { Dictionary, ErrorText } from '../i18n/Dictionary';
import type { Notifications } from './notifications.svelte';

/**
 * Dependencies of the backups store
 * @interface
 */
interface BackupsDeps {
  useCases: Pick<UseCases, 'exportBackup' | 'importBackup' | 'listAutoBackups' | 'restoreAutoBackup'>;
  files: FileDialog;
  notifications: Notifications;
  t: Dictionary;
  /** Reads the games and the lists again once the library was replaced */
  reload: () => Promise<unknown>;
  /** The clock, for the name proposed to an export */
  now: () => Date;
}

/**
 * Name proposed for an export: nextgame-export-YYYY-MM-DD.json, in local time
 * @param date The day of the export
 */
function exportFileName(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `nextgame-export-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

/**
 * Builds the backups store
 * @param deps Use cases, file dialog, notifications, dictionary, reload and clock
 */
function createBackupsStore(deps: BackupsDeps) {
  const { useCases, files, notifications, t } = deps;
  let autoBackups = $state.raw<readonly AutoBackupSummary[] | null>(null);
  let busy = $state(false);

  /**
   * Reads the list of automatic backups again
   * @returns False if the read failed (the error is shown)
   */
  async function refresh(): Promise<boolean> {
    const read = await notifications.attempt(() => useCases.listAutoBackups());
    if (read.ok) autoBackups = read.value;
    return read.ok;
  }

  /**
   * Replaces the library, then reads everything again, even after a failure: what is shown
   * must match what is stored
   * @param action The import or the restore
   * @param refusal What to say if the file is not a valid backup
   */
  async function replace(action: () => Promise<{ autoBackup: string }>, refusal: ErrorText): Promise<boolean> {
    busy = true;
    try {
      const outcome = await notifications.attempt(action, refusal);
      if (outcome.ok) notifications.success(t.settings.data.replaced(outcome.value.autoBackup));
      await Promise.all([deps.reload(), refresh()]);
      return outcome.ok;
    } finally {
      busy = false;
    }
  }

  return {
    /** The automatic backups, newest first; null until read */
    get autoBackups(): readonly AutoBackupSummary[] | null {
      return autoBackups;
    },
    /** True while an import or a restore runs */
    get busy(): boolean {
      return busy;
    },
    refresh,
    /**
     * Asks where to save, then exports the library there
     * @returns False if the user cancelled or the export failed
     */
    async exportLibrary(): Promise<boolean> {
      const chosen = await notifications.attempt(() => files.chooseSaveLocation(exportFileName(deps.now())));
      if (!chosen.ok || chosen.value === null) return false;
      const destination = chosen.value;
      const outcome = await notifications.attempt(() => useCases.exportBackup({ destination }));
      if (outcome.ok) notifications.success(t.settings.data.exported(destination));
      return outcome.ok;
    },
    /**
     * Asks which file to import, then replaces the library with it. The user has confirmed the
     * replacement before.
     * @returns False if the user cancelled or the import failed
     */
    async importLibrary(): Promise<boolean> {
      const chosen = await notifications.attempt(() => files.chooseFileToOpen());
      if (!chosen.ok || chosen.value === null) return false;
      const source = chosen.value;
      return replace(() => useCases.importBackup({ source }), t.settings.data.importRefused);
    },
    /**
     * Replaces the library with an automatic backup. The user has confirmed it before.
     * @param name The backup, as listed
     */
    restore: (name: string) => replace(() => useCases.restoreAutoBackup({ name }), t.settings.data.restoreRefused),
  };
}

type BackupsStore = ReturnType<typeof createBackupsStore>;

export { createBackupsStore, exportFileName };
export type { BackupsStore };
