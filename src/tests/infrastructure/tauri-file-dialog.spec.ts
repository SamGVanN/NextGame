/*
 * TauriFileDialog: hands the choice of a backup file to the dialog plugin
 */

import { describe, it, expect } from 'vitest';
import { BACKUP_FILTERS, createTauriFileDialog } from '../../infrastructure/tauri/TauriFileDialog';

/** A dialog plugin that records its calls and answers the given path */
function fakeDialog(answer: string | null) {
  const calls: { name: string; options: unknown }[] = [];
  return {
    calls,
    dialog: {
      save: async (options: unknown) => {
        calls.push({ name: 'save', options });
        return answer;
      },
      open: async (options: unknown) => {
        calls.push({ name: 'open', options });
        return answer;
      },
    },
  };
}

describe('TauriFileDialog', () => {
  it('asks where to save, with the proposed name and the JSON filter', async () => {
    const { calls, dialog } = fakeDialog('C:/Users/me/Desktop/nextgame-export-2026-12-13.json');
    const path = await createTauriFileDialog(dialog).chooseSaveLocation('nextgame-export-2026-12-13.json');
    expect(path).toBe('C:/Users/me/Desktop/nextgame-export-2026-12-13.json');
    expect(calls).toEqual([
      { name: 'save', options: { defaultPath: 'nextgame-export-2026-12-13.json', filters: BACKUP_FILTERS } },
    ]);
  });

  it('asks for one file to open, not a folder, with the JSON filter', async () => {
    const { calls, dialog } = fakeDialog('C:/Users/me/backup.json');
    expect(await createTauriFileDialog(dialog).chooseFileToOpen()).toBe('C:/Users/me/backup.json');
    expect(calls).toEqual([
      { name: 'open', options: { multiple: false, directory: false, filters: BACKUP_FILTERS } },
    ]);
    expect(BACKUP_FILTERS).toEqual([{ name: 'NextGame backup', extensions: ['json'] }]);
  });

  it('gives null when the user cancels', async () => {
    const files = createTauriFileDialog(fakeDialog(null).dialog);
    expect(await files.chooseSaveLocation('export.json')).toBeNull();
    expect(await files.chooseFileToOpen()).toBeNull();
  });
});
