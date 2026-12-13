/*
 * Options of the drop-down lists
 */

import { describe, it, expect } from 'vitest';
import { createReferenceItem } from '../../../domain/entities/ReferenceItem';
import { PLAY_STATUSES } from '../../../domain/value-objects/PlayStatus';
import { enumOptions, filterEntries, referenceOptions } from '../../../presentation/forms/options';
import { EN } from '../../../presentation/i18n/en';
import { PLATFORM_ARCHIVED } from '../../application/testDependencies';
import { PLATFORM_PC } from '../../domain/gameFactory';

describe('options', () => {
  it('turns list entries into choices, an archived one marked', () => {
    const items = [
      createReferenceItem({ id: PLATFORM_PC, label: 'PC', sortOrder: 0, archived: false }),
      createReferenceItem({ id: PLATFORM_ARCHIVED, label: 'Dreamcast', sortOrder: 1, archived: true }),
    ];
    expect(referenceOptions(items, EN)).toEqual([
      { value: PLATFORM_PC, label: 'PC' },
      { value: PLATFORM_ARCHIVED, label: 'Dreamcast (archived)' },
    ]);
  });

  it('turns the codes of an enumeration into choices with their labels', () => {
    expect(enumOptions(PLAY_STATUSES, EN.playStatus).slice(0, 2)).toEqual([
      { value: 'todo', label: 'To do' },
      { value: 'started', label: 'Started' },
    ]);
  });

  it('offers to the filters the active entries and the archived ones still used', () => {
    const items = [
      createReferenceItem({ id: PLATFORM_PC, label: 'PC', sortOrder: 0, archived: false }),
      createReferenceItem({ id: PLATFORM_ARCHIVED, label: 'Dreamcast', sortOrder: 1, archived: true }),
    ];
    expect(filterEntries(items, new Set()).map((item) => item.label)).toEqual(['PC']);
    expect(filterEntries(items, new Set([PLATFORM_ARCHIVED])).map((item) => item.label)).toEqual(['PC', 'Dreamcast']);
  });
});
