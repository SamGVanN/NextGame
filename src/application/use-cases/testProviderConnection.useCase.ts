/*
 * testProviderConnection
 * Checks the saved key (RAWG) or credentials (IGDB) with a real search, for the « Tester »
 * button of the settings page.
 */

import type { z } from 'zod';
import type { UseCaseDependencies } from '../dependencies';
import { testProviderConnectionSchema } from '../dto/metadata.dto';
import { parseInput } from '../dto/parseInput';
import { ProviderError, type ProviderErrorKind } from '../errors/ProviderError';

type TestProviderConnectionInput = z.input<typeof testProviderConnectionSchema>;

/** Any title: an empty result still proves that the API accepts the key */
const CONNECTION_TEST_TITLE = 'Tetris';

/**
 * Outcome of a connection test
 * @interface
 */
interface ConnectionTestResult {
  /** ok, or why the API cannot be used */
  status: 'ok' | ProviderErrorKind;
  /** What went wrong, null when ok */
  message: string | null;
}

/**
 * Builds the testProviderConnection use case
 * @param deps Ports
 */
function makeTestProviderConnection(deps: UseCaseDependencies) {
  /**
   * Tests the access to an API with the saved settings
   * @param input The API to test
   * @returns ok, not_configured, invalid_credentials, network_error or unexpected_response
   * @throws {ValidationError} If the input is malformed
   * @throws Any error that is not a ProviderError: a bug is never turned into a status
   */
  return async function testProviderConnection(input: TestProviderConnectionInput): Promise<ConnectionTestResult> {
    const { provider } = parseInput(testProviderConnectionSchema, input);
    try {
      await deps[provider].search(CONNECTION_TEST_TITLE);
      return { status: 'ok', message: null };
    } catch (error) {
      if (error instanceof ProviderError) return { status: error.kind, message: error.message };
      throw error;
    }
  };
}

export { CONNECTION_TEST_TITLE, makeTestProviderConnection };
export type { ConnectionTestResult, TestProviderConnectionInput };
