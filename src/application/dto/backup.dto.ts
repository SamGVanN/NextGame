/*
 * Backup DTOs
 * Inputs of the backup use cases.
 */

import { z } from 'zod';
import { AUTO_BACKUP_NAME } from '../services/autoBackup.service';

/** The file chosen by the user in the save dialog */
const exportBackupSchema = z.strictObject({ destination: z.string().min(1) });

/** The file chosen by the user in the open dialog */
const importBackupSchema = z.strictObject({ source: z.string().min(1) });

/** An automatic backup, by the name listAutoBackups gives: nothing else of the folder can be read */
const restoreAutoBackupSchema = z.strictObject({
  name: z.string().regex(AUTO_BACKUP_NAME, 'Not the name of an automatic backup'),
});

export { exportBackupSchema, importBackupSchema, restoreAutoBackupSchema };
