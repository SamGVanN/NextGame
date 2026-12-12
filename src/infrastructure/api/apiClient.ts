/*
 * ApiClient
 * What the API adapters share: sending a request through the HTTP plugin, reading and checking
 * the answer with Zod, and turning every failure into a ProviderError that is logged.
 * Keys, secrets and tokens are removed from every message: the errors of the plugin quote the
 * URL of the request, which holds the RAWG key.
 */

import type { z } from 'zod';
import { ProviderError, type ProviderErrorKind, type ProviderName } from '../../application/errors/ProviderError';
import type { Logger } from '../../application/ports/Logger';
import { ValidationError } from '../../domain/errors/ValidationError';

/**
 * The fetch of tauri-plugin-http, or a fake one in the tests. maxRedirections is an option of
 * the plugin: the APIs used never redirect, so a redirection is refused.
 */
type HttpFetch = (url: string, init: RequestInit & { maxRedirections?: number }) => Promise<Response>;

/** An API that does not answer within this time is treated as unreachable */
const REQUEST_TIMEOUT_MS = 15_000;

/** What replaces a secret in a message */
const HIDDEN = '***';

/** Secrets of a call: absent ones are null */
type Secrets = readonly (string | null)[];

/**
 * Removes the secrets from a text, as written and as they appear in a URL
 * @param text The text
 * @param secrets The keys, secrets and tokens to remove
 */
function hideSecrets(text: string, secrets: Secrets): string {
  let result = text;
  for (const secret of secrets) {
    if (secret === null || secret === '') continue;
    for (const form of new Set([secret, encodeURIComponent(secret), new URLSearchParams({ s: secret }).toString().slice(2)])) {
      result = result.split(form).join(HIDDEN);
    }
  }
  return result;
}

/** The message of anything thrown: the HTTP plugin rejects with plain strings */
function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Calls one API and reports its failures
 */
class ApiClient {
  /**
   * @param provider The API, as named in ProviderError
   * @param label Its name in the messages
   * @param fetch The HTTP fetch
   * @param logger Where failures are written
   */
  constructor(
    private readonly provider: ProviderName,
    private readonly label: string,
    private readonly fetch: HttpFetch,
    private readonly logger: Logger
  ) {}

  /**
   * Builds the error of a failure and logs it: an unexpected answer as an error, the other
   * kinds as information since the user sees them with what to do
   * @param kind Why the call failed
   * @param message What happened and what to do
   * @param secrets The secrets to remove from the message
   */
  fail(kind: ProviderErrorKind, message: string, secrets: Secrets): ProviderError {
    const safe = hideSecrets(message, secrets);
    if (kind === 'unexpected_response') this.logger.error(`${this.label}: ${safe}`);
    else this.logger.info(`${this.label}: ${safe}`);
    return new ProviderError(this.provider, kind, safe);
  }

  /**
   * Sends a request
   * @throws {ProviderError} network_error if the API cannot be reached or does not answer in time
   */
  async send(url: string, init: RequestInit, secrets: Secrets): Promise<Response> {
    try {
      return await this.fetch(url, { ...init, maxRedirections: 0, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (error) {
      throw this.fail(
        'network_error',
        `${this.label} could not be reached (${describe(error)}): check the Internet connection, then try again`,
        secrets
      );
    }
  }

  /**
   * The error of an HTTP status the adapter does not expect (server error, too many requests...)
   */
  unexpectedStatus(response: Response, secrets: Secrets): ProviderError {
    return this.fail(
      'unexpected_response',
      `${this.label} answered HTTP ${response.status}: try again later, or enter the data by hand`,
      secrets
    );
  }

  /**
   * Reads a JSON answer and checks it
   * @param response The answer, with a success status
   * @param schema What the answer must look like
   * @throws {ProviderError} unexpected_response if it is not JSON or not in the expected format
   */
  async readJson<Schema extends z.ZodType>(response: Response, schema: Schema, secrets: Secrets): Promise<z.output<Schema>> {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      // The parser's message is left out: it quotes the start of the body, cut short, so part of
      // a secret the body would repeat could escape hideSecrets
      throw this.fail('unexpected_response', `${this.label} answered something that is not JSON`, secrets);
    }
    const result = schema.safeParse(body);
    if (result.success) return result.data;
    const issues = result.error.issues.map((issue) => `${issue.path.map(String).join('.') || 'answer'}: ${issue.message}`);
    throw this.fail(
      'unexpected_response',
      `${this.label} answered in an unexpected format (${issues.join('; ')}): enter the data by hand`,
      secrets
    );
  }

  /**
   * Builds domain values from a checked answer
   * @param build Calls the domain factories
   * @throws {ProviderError} unexpected_response if a value breaks a rule of the domain
   */
  convert<T>(build: () => T, secrets: Secrets): T {
    try {
      return build();
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error;
      throw this.fail('unexpected_response', `${this.label} sent a value NextGame refuses (${error.message})`, secrets);
    }
  }
}

export { ApiClient, REQUEST_TIMEOUT_MS, hideSecrets };
export type { HttpFetch, Secrets };
