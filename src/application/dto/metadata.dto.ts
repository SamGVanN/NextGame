/*
 * Metadata and settings DTOs
 * Shape of the inputs of the API use cases. As for the games, Zod checks the types only: the
 * rules (Metascore range, real date, external id ≥ 1) stay in the domain factories.
 */

import { z } from 'zod';
import { RELEASE_STATES } from '../../domain/value-objects/ReleaseState';

/** Searches by title; spaces around it are removed */
const searchByTitleSchema = z.strictObject({ title: z.string().trim().min(1, 'Type a title to search for') });

/** A candidate as searchMetadata or searchIgdbMetadata returned it, sent back by the interface */
const metadataCandidateSchema = z.strictObject({
  provider: z.enum(['rawg', 'igdb']),
  externalId: z.number(),
  title: z.string(),
  metascore: z.number().nullable(),
  coverUrl: z.string().nullable(),
  bannerUrl: z.string().nullable(),
  releaseDate: z.string().nullable(),
  releaseState: z.enum(RELEASE_STATES).nullable(),
  platformNames: z.array(z.string()),
});

/** Fields a metadata candidate can fill, that the user may tick to replace a filled value */
const METADATA_FIELDS = ['metascore', 'coverUrl', 'bannerUrl', 'releaseDate', 'releaseState', 'rawgId', 'igdbId'] as const;

const applyMetadataSchema = z.strictObject({
  gameId: z.string(),
  candidate: metadataCandidateSchema,
  replace: z.array(z.enum(METADATA_FIELDS)),
});

/** A key typed by the user: spaces removed, empty means not entered */
const enteredKeySchema = z
  .string()
  .nullable()
  .transform((value) => (value === null || value.trim() === '' ? null : value.trim()));

const providerSettingsSchema = z.strictObject({
  rawgApiKey: enteredKeySchema,
  igdbClientId: enteredKeySchema,
  igdbClientSecret: enteredKeySchema,
});

const testProviderConnectionSchema = z.strictObject({ provider: z.enum(['rawg', 'igdb']) });

/** Fills the empty fields of every game from one API */
const fillMissingMetadataSchema = z.strictObject({ provider: z.enum(['rawg', 'igdb']) });

export {
  METADATA_FIELDS,
  applyMetadataSchema,
  fillMissingMetadataSchema,
  metadataCandidateSchema,
  providerSettingsSchema,
  searchByTitleSchema,
  testProviderConnectionSchema,
};
