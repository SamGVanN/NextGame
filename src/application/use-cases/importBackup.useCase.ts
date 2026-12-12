/*
 * importBackup
 * Replaces the whole library by the content of a backup file chosen by the user.
 */

import type { z } from 'zod';
import type { UseCaseDependencies } from '../dependencies';
import { importBackupSchema } from '../dto/backup.dto';
import { parseInput } from '../dto/parseInput';
import { replaceLibrary } from '../services/autoBackup.service';

type ImportBackupInput = z.input<typeof importBackupSchema>;

/**
 * Builds the importBackup use case
 * @param deps Snapshot repository, backup file, backup storage and clock
 */
function makeImportBackup(deps: Pick<UseCaseDependencies, 'snapshots' | 'backupFile' | 'backups' | 'now'>) {
  /**
   * Reads and checks the whole file, saves the current library as an automatic backup, then
   * replaces the library in one transaction. Any failure leaves the library unchanged.
   * @param input The file chosen in the open dialog
   * @returns The name of the automatic backup that holds the previous library
   * @throws {ValidationError} If the file is not a valid backup, naming the problem
   */
  return async function importBackup(input: ImportBackupInput): Promise<{ autoBackup: string }> {
    const { source } = parseInput(importBackupSchema, input);
    const snapshot = await deps.backupFile.read(source);
    return { autoBackup: await replaceLibrary(deps, snapshot) };
  };
}

export { makeImportBackup };
export type { ImportBackupInput };
