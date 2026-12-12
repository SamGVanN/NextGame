/*
 * ConsoleLogger tests
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { ConsoleLogger } from '../../infrastructure/logging/ConsoleLogger';

afterEach(() => vi.restoreAllMocks());

describe('ConsoleLogger', () => {
  it('writes information and errors to the matching console level', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const logger = new ConsoleLogger();

    logger.info('no key');
    logger.error('bad answer');

    expect(info).toHaveBeenCalledWith('[NextGame] no key');
    expect(error).toHaveBeenCalledWith('[NextGame] bad answer');
  });
});
