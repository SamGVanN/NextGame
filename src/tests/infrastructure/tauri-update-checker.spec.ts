/*
 * TauriUpdateChecker: hands the search, the installation and the restart to the plugins, reports
 * the download, and turns their refusals into an UpdateError
 */

import { describe, it, expect } from 'vitest';
import { UpdateError } from '../../application/errors/UpdateError';
import type { DownloadProgress } from '../../application/ports/UpdateChecker';
import { createTauriUpdateChecker, type DownloadEvent, type PluginUpdate } from '../../infrastructure/updater/TauriUpdateChecker';

/** An update of the plugin that sends these download events, or fails */
function pluginUpdate(version: string, events: DownloadEvent[], failure?: unknown) {
  const update = {
    version,
    closed: false,
    async downloadAndInstall(onEvent?: (event: DownloadEvent) => void): Promise<void> {
      for (const event of events) onEvent?.(event);
      if (failure !== undefined) throw failure;
    },
    async close(): Promise<void> {
      update.closed = true;
    },
  };
  return update;
}

function setup(found: () => Promise<PluginUpdate | null>) {
  let relaunched = 0;
  const updater = createTauriUpdateChecker({
    check: found,
    relaunch: async () => {
      relaunched += 1;
    },
  });
  return { updater, relaunched: () => relaunched };
}

/** The error the updater rejects with */
async function rejection(action: Promise<unknown>): Promise<UpdateError> {
  const error = await action.then(
    () => null,
    (caught: unknown) => caught
  );
  expect(error).toBeInstanceOf(UpdateError);
  return error as UpdateError;
}

describe('TauriUpdateChecker', () => {
  it('says the application is up to date when the plugin finds nothing', async () => {
    expect(await setup(async () => null).updater.check()).toBeNull();
  });

  it('gives the version found, and reports its download', async () => {
    const found = pluginUpdate('0.4.0', [
      { event: 'Started', data: { contentLength: 300 } },
      { event: 'Progress', data: { chunkLength: 100 } },
      { event: 'Progress', data: { chunkLength: 200 } },
      { event: 'Finished' },
    ]);
    const update = (await setup(async () => found).updater.check())!;
    expect(update.version).toBe('0.4.0');
    const progress: DownloadProgress[] = [];
    await update.install((step) => progress.push(step));
    expect(progress).toEqual([
      { downloaded: 0, total: 300 },
      { downloaded: 100, total: 300 },
      { downloaded: 300, total: 300 },
    ]);
  });

  it('reports a download of unknown size', async () => {
    const found = pluginUpdate('0.4.0', [{ event: 'Started', data: {} }, { event: 'Progress', data: { chunkLength: 10 } }]);
    const progress: DownloadProgress[] = [];
    await (await setup(async () => found).updater.check())!.install((step) => progress.push(step));
    expect(progress).toEqual([
      { downloaded: 0, total: null },
      { downloaded: 10, total: null },
    ]);
  });

  it('turns a failed search into an UpdateError of the check stage', async () => {
    const error = await rejection(setup(() => Promise.reject('error sending request for url')).updater.check());
    expect(error).toMatchObject({ stage: 'check', refused: false });
    expect(error.message).toBe('Could not look for a newer version: error sending request for url');
  });

  it('keeps the message of an Error from the plugin', async () => {
    const error = await rejection(setup(() => Promise.reject(new Error('timed out'))).updater.check());
    expect(error.message).toBe('Could not look for a newer version: timed out');
  });

  it('turns a failed installation into an UpdateError of the install stage', async () => {
    const found = pluginUpdate('0.4.0', [], 'Failed to install package');
    const error = await rejection((await setup(async () => found).updater.check())!.install(() => {}));
    expect(error).toMatchObject({ stage: 'install', refused: false });
    expect(error.message).toBe('Could not install the newer version: Failed to install package');
  });

  it('marks an installer refused for its signature', async () => {
    const found = pluginUpdate('0.4.0', [], 'Signature verification failed');
    const error = await rejection((await setup(async () => found).updater.check())!.install(() => {}));
    expect(error).toMatchObject({ stage: 'install', refused: true });
  });

  it('releases the update of the previous search', async () => {
    const first = pluginUpdate('0.4.0', []);
    const second = pluginUpdate('0.4.1', []);
    const updates = [first, second];
    const { updater } = setup(async () => updates.shift() ?? null);
    await updater.check();
    expect(first.closed).toBe(false);
    await updater.check();
    expect(first.closed).toBe(true);
    expect(second.closed).toBe(false);
  });

  it('searches again even when releasing the previous update fails', async () => {
    const first = { ...pluginUpdate('0.4.0', []), close: () => Promise.reject(new Error('resource gone')) };
    const updates: PluginUpdate[] = [first];
    const { updater } = setup(async () => updates.shift() ?? null);
    await updater.check();
    expect(await updater.check()).toBeNull();
  });

  it('restarts through the process plugin', async () => {
    const { updater, relaunched } = setup(async () => null);
    await updater.restart();
    expect(relaunched()).toBe(1);
  });
});
