/*
 * BackupEntry Type
 * Description of a stored backup snapshot
 */

/**
 * Description of a stored backup snapshot
 * @interface
 */
interface BackupEntry {
  name: string;       // Identifies the snapshot in BackupStorage
  createdAt: Date;
  sizeBytes: number;
}

export type { BackupEntry };
