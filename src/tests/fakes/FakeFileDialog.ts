/*
 * FakeFileDialog
 * Test double of the FileDialog port: answers the paths it was told to, as if the user had chosen
 * them, and records the names it proposed.
 */

import type { FileDialog } from '../../application/ports/FileDialog';

/**
 * File dialog that shows nothing
 */
class FakeFileDialog implements FileDialog {
  private saveAnswer: string | null = null;
  private openAnswer: string | null = null;
  /** Names proposed in the save dialog, in order */
  readonly proposedNames: string[] = [];
  /** Number of times the open dialog was shown */
  opens = 0;

  /** The next save dialogs answer this path; null stands for Cancel */
  willSaveTo(path: string | null): void {
    this.saveAnswer = path;
  }

  /** The next open dialogs answer this path; null stands for Cancel */
  willOpen(path: string | null): void {
    this.openAnswer = path;
  }

  async chooseSaveLocation(defaultName: string): Promise<string | null> {
    this.proposedNames.push(defaultName);
    return this.saveAnswer;
  }

  async chooseFileToOpen(): Promise<string | null> {
    this.opens += 1;
    return this.openAnswer;
  }
}

export { FakeFileDialog };
