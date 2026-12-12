/*
 * getProviderSettings and saveProviderSettings
 * The access to the APIs, for the settings page (phase 08). The IGDB token stays internal.
 */

import type { z } from 'zod';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { UseCaseDependencies } from '../dependencies';
import { providerSettingsSchema } from '../dto/metadata.dto';
import { parseInput } from '../dto/parseInput';
import { EMPTY_SETTINGS } from '../ports/SettingsRepository';

type ProviderSettingsInput = z.input<typeof providerSettingsSchema>;

/**
 * Keys and credentials entered by the user; null when not entered
 * @interface
 */
interface ProviderSettings {
  rawgApiKey: string | null;
  igdbClientId: string | null;
  igdbClientSecret: string | null;
}

/**
 * Builds the getProviderSettings use case
 * @param deps Ports
 */
function makeGetProviderSettings(deps: UseCaseDependencies) {
  /**
   * Reads the keys and credentials of the APIs
   * @throws {ValidationError} If the settings file is damaged
   */
  return async function getProviderSettings(): Promise<ProviderSettings> {
    const { rawgApiKey, igdbClientId, igdbClientSecret } = await deps.settings.load();
    return { rawgApiKey, igdbClientId, igdbClientSecret };
  };
}

/**
 * Builds the saveProviderSettings use case
 * @param deps Ports
 */
function makeSaveProviderSettings(deps: UseCaseDependencies) {
  /**
   * Saves the keys and credentials of the APIs. Spaces around them are removed, an empty value
   * means not entered. The IGDB token is dropped when the IGDB credentials change.
   * @param input All three values
   * @returns The saved values
   * @throws {ValidationError} If the input is malformed
   */
  return async function saveProviderSettings(input: ProviderSettingsInput): Promise<ProviderSettings> {
    const entered = parseInput(providerSettingsSchema, input);
    // A damaged file asks the user to enter the keys again: what they enter now replaces it
    const current = await deps.settings.load().catch((error: unknown) => {
      if (error instanceof ValidationError) return EMPTY_SETTINGS;
      throw error;
    });
    const sameIgdbAccess =
      entered.igdbClientId === current.igdbClientId && entered.igdbClientSecret === current.igdbClientSecret;
    await deps.settings.save({ ...entered, igdbToken: sameIgdbAccess ? current.igdbToken : null });
    return entered;
  };
}

export { makeGetProviderSettings, makeSaveProviderSettings };
export type { ProviderSettings, ProviderSettingsInput };
