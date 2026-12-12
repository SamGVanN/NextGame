/*
 * ProviderError
 * Failure of an external API (RAWG, IGDB). Its kind tells the interface what the user can do;
 * its message never contains a key, a secret or a token.
 */

import type { MetadataProviderId } from '../../domain/types/GameMetadata';

/** Why the call failed */
const PROVIDER_ERROR_KINDS = ['not_configured', 'invalid_credentials', 'network_error', 'unexpected_response'] as const;

type ProviderErrorKind = (typeof PROVIDER_ERROR_KINDS)[number];

/** The external APIs */
type ProviderName = MetadataProviderId;

/**
 * Failure of an external API
 * @class
 */
class ProviderError extends Error {
  /**
   * @param provider The API that failed
   * @param kind not_configured: no key or credentials in the settings; invalid_credentials: the API
   *   refuses them; network_error: the API could not be reached; unexpected_response: it answered
   *   something the application does not understand
   * @param message What happened and what to do, without any secret
   */
  constructor(
    readonly provider: ProviderName,
    readonly kind: ProviderErrorKind,
    message: string
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

export { PROVIDER_ERROR_KINDS, ProviderError };
export type { ProviderErrorKind, ProviderName };
