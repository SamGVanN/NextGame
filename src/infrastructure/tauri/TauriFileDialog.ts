/*
 * TauriFileDialog
 * The native dialogs of tauri-plugin-dialog, for the backup files. The plugin adds the chosen file
 * to the file system scope, so that tauri-plugin-fs may read or write it (phase 04 LOG).
 */

import type { FileDialog } from '../../application/ports/FileDialog';

/** Backup files are JSON: the dialogs show them first */
const BACKUP_FILTERS = [{ name: 'NextGame backup', extensions: ['json'] }];

/**
 * The functions of @tauri-apps/plugin-dialog that are used, injected so that tests can pass fakes
 * @interface
 */
interface DialogFunctions {
  save(options: { defaultPath: string; filters: typeof BACKUP_FILTERS }): Promise<string | null>;
  open(options: { multiple: false; directory: false; filters: typeof BACKUP_FILTERS }): Promise<string | null>;
}

/**
 * File dialog on the dialog plugin
 * @param dialog save and open of @tauri-apps/plugin-dialog
 */
function createTauriFileDialog(dialog: DialogFunctions): FileDialog {
  return {
    chooseSaveLocation: (defaultName) => dialog.save({ defaultPath: defaultName, filters: BACKUP_FILTERS }),
    chooseFileToOpen: () => dialog.open({ multiple: false, directory: false, filters: BACKUP_FILTERS }),
  };
}

export { BACKUP_FILTERS, createTauriFileDialog };
