/*
 * Format checks Tests
 */

import { describe, it, expect } from 'vitest';
import { isIsoDate, isUuidV4 } from '../../domain/validation/formats';

describe('isUuidV4', () => {
  it.each([crypto.randomUUID(), '0B6F6C62-3F4E-4D5A-9A43-7C1D2E3F4A5B'])('accepts %s', (value) => {
    expect(isUuidV4(value)).toBe(true);
  });

  it.each([
    '',
    'game-1',
    '0b6f6c62-3f4e-1d5a-9a43-7c1d2e3f4a5b', // version 1
    '0b6f6c62-3f4e-4d5a-7a43-7c1d2e3f4a5b', // wrong variant
    ' 0b6f6c62-3f4e-4d5a-9a43-7c1d2e3f4a5b',
  ])('rejects %j', (value) => {
    expect(isUuidV4(value)).toBe(false);
  });
});

describe('isIsoDate', () => {
  it.each(['2024-02-29', '1998-11-21', '2025-12-31'])('accepts %s', (value) => {
    expect(isIsoDate(value)).toBe(true);
  });

  it.each([
    '',
    '2025-02-29', // not a leap year
    '2025-02-30',
    '2025-13-01',
    '2025-00-10',
    '2025-1-01',
    '21/11/1998',
    '2025-01-01T00:00:00Z',
  ])('rejects %j', (value) => {
    expect(isIsoDate(value)).toBe(false);
  });
});
