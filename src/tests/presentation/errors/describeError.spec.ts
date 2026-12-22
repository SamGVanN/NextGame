/*
 * describeError: every error of a use case becomes what happened and what to do, keeps its
 * original message, and is logged unless its source already did.
 */

import { describe, it, expect } from 'vitest';
import { PROVIDER_ERROR_KINDS, ProviderError } from '../../../application/errors/ProviderError';
import { UpdateError } from '../../../application/errors/UpdateError';
import { DuplicateGameError } from '../../../domain/errors/DuplicateGameError';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { describeError } from '../../../presentation/errors/describeError';
import { EN } from '../../../presentation/i18n/en';

describe('describeError', () => {
  it.each(PROVIDER_ERROR_KINDS)('names the API and what to do for a provider error "%s"', (kind) => {
    const described = describeError(new ProviderError('igdb', kind, 'IGDB answered HTTP 500'), EN);
    expect(described).toEqual({ ...EN.errors.provider[kind]('IGDB'), detail: 'IGDB answered HTTP 500', log: null });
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
    expect(described).toEqual({ ...EN.errors.validation, detail: 'title: Too small', log: 'error' });
  });

  it('describes a refused file with the given text, as an expected failure logged as info', () => {
    const refusal = { message: 'This file cannot be imported.', action: 'Choose another file.' };
    const described = describeError(new ValidationError('The file is not valid JSON'), EN, refusal);
    expect(described).toEqual({ ...refusal, detail: 'The file is not valid JSON', log: 'info' });
  });

  it('keeps any other error of a file action as it is: only a refusal is expected', () => {
    const refusal = { message: 'This file cannot be imported.', action: 'Choose another file.' };
    expect(describeError(new Error('disk full'), EN, refusal)).toEqual({
      ...EN.errors.unexpected,
      detail: 'disk full',
      log: 'error',
    });
    expect(describeError(new NotFoundError('Backup not found'), EN, refusal).log).toBe('error');
    expect(describeError(new ProviderError('rawg', 'network_error', 'offline'), EN, refusal).log).toBeNull();
  });

  it('names the game already in the library, says what to do, and logs it as an expected refusal', () => {
    const described = describeError(new DuplicateGameError('Ōkami', 'title'), EN);
    expect(described).toEqual({
      ...EN.errors.duplicateGame('Ōkami', 'title'),
      detail: 'A game with this title is already in the library: Ōkami',
      log: 'info',
    });
    expect(described.message).toContain('Ōkami');
    expect(described.action).not.toBe('');
  });

  it.each([
    ['rawgId', 'RAWG'],
    ['igdbId', 'IGDB'],
  ] as const)('says when the game already there has the same %s', (by, provider) => {
    const described = describeError(new DuplicateGameError('Ōkami', by), EN);
    expect(described).toEqual({
      ...EN.errors.duplicateGame('Ōkami', by),
      detail: `A game with this ${provider} id is already in the library: Ōkami`,
      log: 'info',
    });
    expect(described.message).toBe(`Ōkami is already in your lists, with the same ${provider} id.`);
  });

  it('describes a missing item', () => {
    const described = describeError(new NotFoundError('Game x not found'), EN);
    expect(described).toEqual({ ...EN.errors.notFound, detail: 'Game x not found', log: 'error' });
  });

  it.each(['check', 'install'] as const)('says what to do when the update fails at the %s stage, an expected failure logged as info', (stage) => {
    const described = describeError(new UpdateError(stage, false, 'error sending request'), EN);
    expect(described).toEqual({ ...EN.errors.update[stage], detail: 'error sending request', log: 'info' });
    expect(described.action).toContain('releases page');
  });

  it('logs an installer refused for its signature as an error: the user cannot solve it', () => {
    const described = describeError(new UpdateError('install', true, 'InvalidSignature'), EN);
    expect(described).toEqual({ ...EN.errors.update.refused, detail: 'InvalidSignature', log: 'error' });
  });

  it('describes any other error as unexpected, with its message', () => {
    const described = describeError(new TypeError('x is undefined'), EN);
    expect(described).toEqual({ ...EN.errors.unexpected, detail: 'x is undefined', log: 'error' });
  });

  it.each([
    ['a string', 'disk full', 'disk full'],
    ['a number', 42, '42'],
    ['undefined', undefined, ''],
    ['null', null, ''],
  ])('keeps whatever was thrown as details: %s', (_name, thrown, detail) => {
    expect(describeError(thrown, EN)).toEqual({ ...EN.errors.unexpected, detail, log: 'error' });
  });
});
