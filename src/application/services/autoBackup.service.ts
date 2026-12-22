/*
 * Automatic backups
 * Naming, creation and rotation of the backups made before any import or restore
 * (docs/DEVELOPMENT/data-safety.md) or a filling of missing metadata, and the replacement of the
 * library that they protect.
 */

import { assertConsistentSnapshot } from '../../domain/services/snapshot.service';
import type { BackupStorage } from '../../domain/ports/BackupStorage';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';
import type { UseCaseDependencies } from '../dependencies';

/** Number of automatic backups kept by the rotation */
const MAX_AUTO_BACKUPS = 30;

/** auto_YYYY-MM-DDTHH-mm-ss.json, in local time: the only files the rotation may delete */
const AUTO_BACKUP_NAME = /^auto_\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.json$/;

/**
 * Name of the automatic backup made at a given time, in local time
 * @param date The time of the backup
 */
function autoBackupName(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
  return `auto_${day}T${time}.json`;
}

/**
 * Tells whether a stored backup is an automatic one, by its name
 * @param name The backup name
 */
function isAutoBackupName(name: string): boolean {
  return AUTO_BACKUP_NAME.test(name);
}

/**
 * Deletes the oldest automatic backups beyond MAX_AUTO_BACKUPS. Other files are never touched.
 * The name holds the local time, so the name order is the time order.
 * @param backups The backup storage
 */
async function rotateAutoBackups(backups: BackupStorage): Promise<void> {
  const names = (await backups.list())
    .map((entry) => entry.name)
    .filter(isAutoBackupName)
    .sort()
    .reverse();
  for (const name of names.slice(MAX_AUTO_BACKUPS)) await backups.delete(name);
}

/**
 * Saves the current library as an automatic backup, then applies the rotation
 * @param deps Snapshot repository, backup storage and clock
 * @returns The name of the backup
 */
async function createAutoBackup(deps: Pick<UseCaseDependencies, 'snapshots' | 'backups' | 'now'>): Promise<string> {
  const name = autoBackupName(deps.now());
  await deps.backups.write(name, await deps.snapshots.readAll());
  await rotateAutoBackups(deps.backups);
  return name;
}

/**
 * Replaces the whole library by a snapshot, the way import and restore must
 * (data-safety.md): check everything, save the current library, then replace in one
 * transaction. Any failure stops before the replacement, so nothing is changed.
 * @param deps Snapshot repository, backup storage and clock
 * @param snapshot The new library, built by the domain factories
 * @returns The name of the automatic backup that holds the previous library
 * @throws {ValidationError} If the snapshot breaks a cross-object rule
 */
async function replaceLibrary(
  deps: Pick<UseCaseDependencies, 'snapshots' | 'backups' | 'now'>,
  snapshot: DataSnapshot
): Promise<string> {
  assertConsistentSnapshot(snapshot);
  const autoBackup = await createAutoBackup(deps);
  await deps.snapshots.replaceAll(snapshot);
  return autoBackup;
}

export { AUTO_BACKUP_NAME, MAX_AUTO_BACKUPS, autoBackupName, createAutoBackup, isAutoBackupName, replaceLibrary };
