/*
 * exportBackup
 * Saves the whole library to a file chosen by the user (manual export).
 */

import type { z } from 'zod';
import type { UseCaseDependencies } from '../dependencies';
import { exportBackupSchema } from '../dto/backup.dto';
import { parseInput } from '../dto/parseInput';

type ExportBackupInput = z.input<typeof exportBackupSchema>;

/**
 * Builds the exportBackup use case
 * @param deps Snapshot repository and backup file
 */
function makeExportBackup(deps: Pick<UseCaseDependencies, 'snapshots' | 'backupFile'>) {
  /**
   * Writes every list entry (archived included) and every game to the file.
   * The application never deletes a manual export.
   * @param input The file chosen in the save dialog
   */
  return async function exportBackup(input: ExportBackupInput): Promise<void> {
    const { destination } = parseInput(exportBackupSchema, input);
    await deps.backupFile.write(destination, await deps.snapshots.readAll());
  };
}

export { makeExportBackup };
export type { ExportBackupInput };
