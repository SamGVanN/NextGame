/*
 * describeError: every error of a use case becomes what happened and what to do, keeps its
 * original message, and is logged unless its source already did.
 */

import { describe, it, expect } from 'vitest';
import { PROVIDER_ERROR_KINDS, ProviderError } from '../../../application/errors/ProviderError';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { describeError } from '../../../presentation/errors/describeError';
import { EN } from '../../../presentation/i18n/en';

describe('describeError', () => {
  it.each(PROVIDER_ERROR_KINDS)('names the API and what to do for a provider error "%s"', (kind) => {
    const described = describeError(new ProviderError('igdb', kind, 'IGDB answered HTTP 500'), EN);
    expect(described).toEqual({ ...EN.errors.provider[kind]('IGDB'), detail: 'IGDB answered HTTP 500', log: false });
    expect(described.message).toContain('IGDB');
    expect(described.action).not.toBe('');
  });

  it('sends a missing key to the settings', () => {
    const described = describeError(new ProviderError('rawg', 'not_configured', 'No RAWG API key'), EN);
    expect(described.message).toBe('RAWG is not set up.');
    expect(described.action).toContain('Settings');
  });

  it('describes a refused value and keeps the reason as details', () => {
    const described = describeError(new ValidationError('title: Too small'), EN);
    expect(described).toEqual({ ...EN.errors.validation, detail: 'title: Too small', log: true });
  });

  it('describes a missing item', () => {
    const described = describeError(new NotFoundError('Game x not found'), EN);
    expect(described).toEqual({ ...EN.errors.notFound, detail: 'Game x not found', log: true });
  });

  it('describes any other error as unexpected, with its message', () => {
    const described = describeError(new TypeError('x is undefined'), EN);
    expect(described).toEqual({ ...EN.errors.unexpected, detail: 'x is undefined', log: true });
  });

  it.each([
    ['a string', 'disk full', 'disk full'],
    ['a number', 42, '42'],
    ['undefined', undefined, ''],
    ['null', null, ''],
  ])('keeps whatever was thrown as details: %s', (_name, thrown, detail) => {
    expect(describeError(thrown, EN)).toEqual({ ...EN.errors.unexpected, detail, log: true });
  });
});
