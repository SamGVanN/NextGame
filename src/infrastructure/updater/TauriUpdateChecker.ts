/*
 * TauriUpdateChecker
 * Updates through tauri-plugin-updater: the plugin reads latest.json from the latest published
 * GitHub release (endpoint in src-tauri/tauri.conf.json), checks the signature of the installer
 * with the public key of the application, then installs it. tauri-plugin-process restarts.
 */

import { UpdateError, type UpdateStage } from '../../application/errors/UpdateError';
import type { AvailableUpdate, DownloadProgress, UpdateChecker } from '../../application/ports/UpdateChecker';

/** A download event of the plugin */
type DownloadEvent =
  | { event: 'Started'; data: { contentLength?: number } }
  | { event: 'Progress'; data: { chunkLength: number } }
  | { event: 'Finished' };

/** The part of the plugin's Update this adapter uses */
interface PluginUpdate {
  version: string;
  downloadAndInstall(onEvent?: (event: DownloadEvent) => void): Promise<void>;
  close(): Promise<void>;
}

/**
 * The plugin functions, injected so that tests can pass fakes
 * @interface
 */
interface UpdaterPlugins {
  /** check of @tauri-apps/plugin-updater */
  check: () => Promise<PluginUpdate | null>;
  /** relaunch of @tauri-apps/plugin-process */
  relaunch: () => Promise<void>;
}

/** The updater refuses an installer whose signature does not match the public key */
const SIGNATURE_FAILURE = /signature|signed|minisign/i;

/**
 * The plugin rejects with a plain string: turns it into an UpdateError
 * @param stage When it failed
 * @param error What the plugin threw
 */
function updateError(stage: UpdateStage, error: unknown): UpdateError {
  const cause = error instanceof Error ? error.message : String(error);
  const refused = stage === 'install' && SIGNATURE_FAILURE.test(cause);
  return new UpdateError(stage, refused, `${stage === 'check' ? 'Could not look for a newer version' : 'Could not install the newer version'}: ${cause}`);
}

/**
 * Update checker on the updater and process plugins
 * @param plugins check and relaunch of the plugins
 */
function createTauriUpdateChecker(plugins: UpdaterPlugins): UpdateChecker {
  /** The update of the last search: it holds a resource of the plugin, released by the next one */
  let pending: PluginUpdate | null = null;

  async function release(): Promise<void> {
    const previous = pending;
    pending = null;
    // Freeing memory only: a failure changes nothing for the user
    await previous?.close().catch(() => {});
  }

  return {
    async check(): Promise<AvailableUpdate | null> {
      await release();
      let update: PluginUpdate | null;
      try {
        update = await plugins.check();
      } catch (error) {
        throw updateError('check', error);
      }
      if (update === null) return null;
      pending = update;
      const found = update;
      return {
        version: found.version,
        async install(onProgress: (progress: DownloadProgress) => void): Promise<void> {
          let downloaded = 0;
          let total: number | null = null;
          try {
            await found.downloadAndInstall((event) => {
              if (event.event === 'Started') total = event.data.contentLength ?? null;
              else if (event.event === 'Progress') downloaded += event.data.chunkLength;
              else return;
              onProgress({ downloaded, total });
            });
          } catch (error) {
            throw updateError('install', error);
          }
        },
      };
    },

    restart(): Promise<void> {
      return plugins.relaunch();
    },
  };
}

export { createTauriUpdateChecker };
export type { DownloadEvent, PluginUpdate, UpdaterPlugins };
