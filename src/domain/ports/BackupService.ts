/*
 * BackupService Port
 * Defines the interface for backup and export functionality
 */

import type { Game } from '../entities/Game';

/**
 * Interface for backup and export operations
 * @interface
 */
interface BackupService {
  /**
   * Exports games to a backup file
   * @param games The games to export
   * @returns Promise resolving when export is complete
   */
  export(games: Game[]): Promise<void>;

  /**
   * Imports games from a backup file
   * @param filePath The path to the backup file
   * @returns Promise resolving to the imported games
   */
  import(filePath: string): Promise<Game[]>;

  /**
   * Lists available backups
   * @returns Promise resolving to an array of backup file paths
   */
  listBackups(): Promise<string[]>;
}

export type { BackupService };