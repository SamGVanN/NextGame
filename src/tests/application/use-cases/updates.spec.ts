/*
 * Updates: the search for a newer version, its installation after an automatic backup, and the
 * choice of searching at each start (plan 13)
 */

import { describe, it, expect } from 'vitest';
import { createUseCases } from '../../../application/createUseCases';
import { UpdateError } from '../../../application/errors/UpdateError';
import type { DownloadProgress } from '../../../application/ports/UpdateChecker';
import { autoBackupName } from '../../../application/services/autoBackup.service';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { NOW, collection, createTestDependencies } from '../testDependencies';

function setup() {
  const deps = createTestDependencies(collection());
  return { deps, useCases: createUseCases(deps) };
}

describe('checkForUpdate', () => {
  it('says the application is up to date when no newer version is published', async () => {
    const { deps, useCases } = setup();
    expect(await useCases.checkForUpdate()).toBeNull();
    expect(deps.updater.events).toEqual(['check']);
  });

  it('gives the newer version', async () => {
    const { deps, useCases } = setup();
    deps.updater.offer('0.4.0');
    expect((await useCases.checkForUpdate())?.version).toBe('0.4.0');
  });

  it('lets the failure of the search through', async () => {
    const { deps, useCases } = setup();
    deps.updater.failCheck(new UpdateError('check', false, 'error sending request'));
    await expect(useCases.checkForUpdate()).rejects.toThrow(UpdateError);
  });
});

describe('installUpdate', () => {
  async function available() {
    const { deps, useCases } = setup();
    deps.updater.offer('0.4.0');
    const update = (await useCases.checkForUpdate())!;
    return { deps, useCases, update };
  }

  it('backs the library up, installs the version, then restarts', async () => {
    const { deps, useCases, update } = await available();
    const progress: DownloadProgress[] = [];
    await useCases.installUpdate(update, (step) => progress.push(step));
    expect(deps.backups.names()).toEqual([autoBackupName(NOW)]);
    expect(deps.updater.events).toEqual(['check', 'install 0.4.0', 'restart']);
    expect(progress).toEqual(deps.updater.progress);
  });

  it('downloads nothing when the backup fails', async () => {
    const { deps, useCases, update } = await available();
    deps.backups.failNext('write', new Error('Disk full'));
    await expect(useCases.installUpdate(update, () => {})).rejects.toThrow('Disk full');
    expect(deps.updater.events).toEqual(['check']);
  });

  it('does not restart when the installation fails; the backup stays', async () => {
    const { deps, useCases, update } = await available();
    deps.updater.failInstall(new UpdateError('install', true, 'InvalidSignature'));
    await expect(useCases.installUpdate(update, () => {})).rejects.toThrow('InvalidSignature');
    expect(deps.updater.events).toEqual(['check', 'install 0.4.0']);
    expect(deps.backups.names()).toEqual([autoBackupName(NOW)]);
  });
});

describe('update preferences', () => {
  it('do not search at each start until the user asks', async () => {
    expect(await setup().useCases.getUpdatePreferences()).toEqual({ checkAtStartup: false });
  });

  it('are saved and read back', async () => {
    const { deps, useCases } = setup();
    expect(await useCases.saveUpdatePreferences({ checkAtStartup: true })).toEqual({ checkAtStartup: true });
    expect(deps.updatePreferences.current()).toEqual({ checkAtStartup: true });
    expect(await useCases.getUpdatePreferences()).toEqual({ checkAtStartup: true });
  });

  it('refuse a malformed input', async () => {
    const { deps, useCases } = setup();
    await expect(useCases.saveUpdatePreferences({ checkAtStartup: 'yes' } as never)).rejects.toThrow(ValidationError);
    expect(deps.updatePreferences.current()).toEqual({ checkAtStartup: false });
  });

  it('let damaged preferences be known, and replaced by saving', async () => {
    const { deps, useCases } = setup();
    deps.updatePreferences.breakFile(new ValidationError('updates.checkAtStartup: Expected boolean'));
    await expect(useCases.getUpdatePreferences()).rejects.toThrow(ValidationError);
    await useCases.saveUpdatePreferences({ checkAtStartup: true });
    expect(await useCases.getUpdatePreferences()).toEqual({ checkAtStartup: true });
  });
});
