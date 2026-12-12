/*
 * listAutoBackups
 * The automatic backups, newest first, with what the user needs to choose one.
 */

import { ValidationError } from '../../domain/errors/ValidationError';
import type { UseCaseDependencies } from '../dependencies';
import { isAutoBackupName } from '../services/autoBackup.service';

/**
 * An automatic backup as the interface shows it
 * @interface
 */
interface AutoBackupSummary {
  name: string;
  createdAt: Date;
  sizeBytes: number;
  /** Number of games, null if the file is not a valid backup */
  gameCount: number | null;
  /** Why the file cannot be restored, null if it is valid */
  problem: string | null;
}

/**
 * Builds the listAutoBackups use case
 * @param deps Backup storage
 */
function makeListAutoBackups(deps: Pick<UseCaseDependencies, 'backups'>) {
  /**
   * Lists the automatic backups, newest first. Each one is read to count its games: an invalid
   * file stays in the list with its problem, so that the user sees it.
   */
  return async function listAutoBackups(): Promise<AutoBackupSummary[]> {
    const entries = (await deps.backups.list())
      .filter((entry) => isAutoBackupName(entry.name))
      .sort((a, b) => b.name.localeCompare(a.name));
    const summaries: AutoBackupSummary[] = [];
    for (const entry of entries) {
      const summary = { ...entry, gameCount: null, problem: null };
      try {
        const snapshot = await deps.backups.read(entry.name);
        summaries.push({ ...summary, gameCount: snapshot.games.length });
      } catch (error) {
        if (!(error instanceof ValidationError)) throw error;
        summaries.push({ ...summary, problem: error.message });
      }
    }
    return summaries;
  };
}

export { makeListAutoBackups };
export type { AutoBackupSummary };
