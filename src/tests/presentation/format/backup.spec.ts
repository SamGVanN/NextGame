/*
 * Backup formats: date and size of an automatic backup
 */

import { describe, it, expect } from 'vitest';
import { formatDateTime, formatFileSize } from '../../../presentation/format/backup';

describe('backup formats', () => {
  it('shows a date as YYYY-MM-DD HH:mm in local time', () => {
    expect(formatDateTime(new Date(2026, 11, 3, 9, 5, 59))).toBe('2026-12-03 09:05');
  });

  it.each([
    [0, '0 B'],
    [1023, '1023 B'],
    [1024, '1.0 KB'],
    [15_360, '15.0 KB'],
    [1_048_575, '1024.0 KB'],
    [1_048_576, '1.0 MB'],
    [2_621_440, '2.5 MB'],
  ])('shows %i bytes as %s', (bytes, text) => {
    expect(formatFileSize(bytes)).toBe(text);
  });
});
