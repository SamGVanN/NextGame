/*
 * getProviderSettings and saveProviderSettings
 */

import { describe, it, expect } from 'vitest';
import { createUseCases } from '../../../application/createUseCases';
import type { Settings } from '../../../application/ports/SettingsRepository';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { InMemorySettingsRepository } from '../../fakes/InMemorySettingsRepository';
import { createTestDependencies } from '../testDependencies';

const TOKEN = { accessToken: 'token', expiresAt: new Date('2027-01-01T00:00:00Z') };

const SAVED: Settings = { rawgApiKey: 'rawg', igdbClientId: 'id', igdbClientSecret: 'secret', igdbToken: TOKEN };

function setup(settings: Partial<Settings> = SAVED) {
  const deps = createTestDependencies();
  deps.settings = new InMemorySettingsRepository(settings);
  return { deps, useCases: createUseCases(deps) };
}

describe('getProviderSettings', () => {
  it('gives the keys and credentials, not the token', async () => {
    expect(await setup().useCases.getProviderSettings()).toEqual({
      rawgApiKey: 'rawg',
      igdbClientId: 'id',
      igdbClientSecret: 'secret',
    });
  });

  it('gives nulls before anything is entered', async () => {
    expect(await setup({}).useCases.getProviderSettings()).toEqual({
      rawgApiKey: null,
      igdbClientId: null,
      igdbClientSecret: null,
    });
  });

  it('passes on the error of a damaged file', async () => {
    const { deps, useCases } = setup();
    deps.settings.breakFile(new ValidationError('The settings file settings.json is damaged'));
    await expect(useCases.getProviderSettings()).rejects.toThrow('damaged');
  });
});

describe('saveProviderSettings', () => {
  it('removes the spaces around the values and turns an empty one into null', async () => {
    const { deps, useCases } = setup({});

    const saved = await useCases.saveProviderSettings({ rawgApiKey: '  new-key ', igdbClientId: '   ', igdbClientSecret: null });

    expect(saved).toEqual({ rawgApiKey: 'new-key', igdbClientId: null, igdbClientSecret: null });
    expect(deps.settings.current()).toEqual({ ...saved, igdbToken: null });
  });

  it('keeps the IGDB token when the IGDB credentials do not change', async () => {
    const { deps, useCases } = setup();
    await useCases.saveProviderSettings({ rawgApiKey: 'other', igdbClientId: 'id', igdbClientSecret: 'secret' });
    expect(deps.settings.current().igdbToken).toEqual(TOKEN);
  });

  it.each([
    ['Client ID', { igdbClientId: 'other-id', igdbClientSecret: 'secret' }],
    ['Client Secret', { igdbClientId: 'id', igdbClientSecret: 'other-secret' }],
  ])('drops the IGDB token when the %s changes', async (_case, igdb) => {
    const { deps, useCases } = setup();
    await useCases.saveProviderSettings({ rawgApiKey: 'rawg', ...igdb });
    expect(deps.settings.current().igdbToken).toBeNull();
  });

  it('replaces a damaged file with the values entered, as its error asks', async () => {
    const { deps, useCases } = setup();
    deps.settings.breakFile(new ValidationError('The settings file settings.json is damaged'));

    await useCases.saveProviderSettings({ rawgApiKey: 'rawg', igdbClientId: 'id', igdbClientSecret: 'secret' });

    expect(deps.settings.current()).toEqual({ ...SAVED, igdbToken: null });
  });

  it('stops on any other reading failure, without saving', async () => {
    const { deps, useCases } = setup();
    deps.settings.breakFile(new Error('store locked'));

    await expect(
      useCases.saveProviderSettings({ rawgApiKey: 'x', igdbClientId: null, igdbClientSecret: null })
    ).rejects.toThrow('store locked');
    expect(deps.settings.saves).toBe(0);
  });

  it('refuses a malformed input', async () => {
    const { useCases } = setup();
    await expect(useCases.saveProviderSettings({ rawgApiKey: 42 } as never)).rejects.toThrow(ValidationError);
  });
});
