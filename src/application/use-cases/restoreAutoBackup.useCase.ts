/*
 * restoreAutoBackup
 * Replaces the whole library by an automatic backup, the same way as an import.
 */

import type { z } from 'zod';
import type { UseCaseDependencies } from '../dependencies';
import { restoreAutoBackupSchema } from '../dto/backup.dto';
import { parseInput } from '../dto/parseInput';
import { replaceLibrary } from '../services/autoBackup.service';

type RestoreAutoBackupInput = z.input<typeof restoreAutoBackupSchema>;

/**
 * Builds the restoreAutoBackup use case
 * @param deps Snapshot repository, backup storage and clock
 */
function makeRestoreAutoBackup(deps: Pick<UseCaseDependencies, 'snapshots' | 'backups' | 'now'>) {
  /**
   * Reads and checks the backup, saves the current library as a new automatic backup, then
   * replaces the library in one transaction. Any failure leaves the library unchanged.
   * @param input The name of the backup, as listAutoBackups gives it
   * @returns The name of the automatic backup that holds the previous library
   * @throws {NotFoundError} If the backup does not exist
   * @throws {ValidationError} If the name is not an automatic backup's or the file is invalid
   */
  return async function restoreAutoBackup(input: RestoreAutoBackupInput): Promise<{ autoBackup: string }> {
    const { name } = parseInput(restoreAutoBackupSchema, input);
    const snapshot = await deps.backups.read(name);
    return { autoBackup: await replaceLibrary(deps, snapshot) };
  };
}

export { makeRestoreAutoBackup };
export type { RestoreAutoBackupInput };
