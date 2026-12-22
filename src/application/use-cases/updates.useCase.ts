/*
 * checkForUpdate, installUpdate, getUpdatePreferences and saveUpdatePreferences
 * The updates of NextGame from its GitHub releases (plan 13, APP-08 to APP-10).
 */

import type { z } from 'zod';
import type { UseCaseDependencies } from '../dependencies';
import { parseInput } from '../dto/parseInput';
import { updatePreferencesSchema } from '../dto/update.dto';
import type { AvailableUpdate, DownloadProgress } from '../ports/UpdateChecker';
import type { UpdatePreferences } from '../ports/UpdatePreferencesRepository';
import { createAutoBackup } from '../services/autoBackup.service';

type UpdatePreferencesInput = z.input<typeof updatePreferencesSchema>;

/**
 * Builds the checkForUpdate use case
 * @param deps The updater
 */
function makeCheckForUpdate(deps: Pick<UseCaseDependencies, 'updater'>) {
  /**
   * Looks for a newer version among the published releases
   * @returns The newer version, or null if NextGame is up to date
   * @throws {UpdateError} If the releases could not be read
   */
  return function checkForUpdate(): Promise<AvailableUpdate | null> {
    return deps.updater.check();
  };
}

/**
 * Builds the installUpdate use case
 * @param deps The updater, and what the automatic backup needs
 */
function makeInstallUpdate(deps: Pick<UseCaseDependencies, 'updater' | 'snapshots' | 'backups' | 'now'>) {
  /**
   * Saves the library as an automatic backup, installs the new version, then restarts NextGame.
   * If the backup fails, nothing is downloaded.
   * @param update The version found by checkForUpdate
   * @param onProgress Called as the download goes
   * @throws {UpdateError} If the download, the signature or the installation fails
   */
  return async function installUpdate(update: AvailableUpdate, onProgress: (progress: DownloadProgress) => void): Promise<void> {
    await createAutoBackup(deps);
    await update.install(onProgress);
    await deps.updater.restart();
  };
}

/**
 * Builds the getUpdatePreferences use case
 * @param deps The update preferences
 */
function makeGetUpdatePreferences(deps: Pick<UseCaseDependencies, 'updatePreferences'>) {
  /**
   * Reads whether NextGame looks for a newer version when it starts
   * @throws {ValidationError} If they are damaged in the settings file
   */
  return function getUpdatePreferences(): Promise<UpdatePreferences> {
    return deps.updatePreferences.load();
  };
}

/**
 * Builds the saveUpdatePreferences use case
 * @param deps The update preferences
 */
function makeSaveUpdatePreferences(deps: Pick<UseCaseDependencies, 'updatePreferences'>) {
  /**
   * Saves the preferences; they replace damaged ones
   * @param input All the preferences
   * @returns The saved preferences
   * @throws {ValidationError} If the input is malformed
   */
  return async function saveUpdatePreferences(input: UpdatePreferencesInput): Promise<UpdatePreferences> {
    const preferences = parseInput(updatePreferencesSchema, input);
    await deps.updatePreferences.save(preferences);
    return preferences;
  };
}

export { makeCheckForUpdate, makeGetUpdatePreferences, makeInstallUpdate, makeSaveUpdatePreferences };
export type { UpdatePreferencesInput };
