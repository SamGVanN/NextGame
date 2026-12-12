/*
 * ReferenceItem Entity Tests
 * Invariants and pure operations of platform, source and genre entries
 */

import { describe, it, expect } from 'vitest';
import {
  archiveReferenceItem,
  assertUniqueLabel,
  createReferenceItem,
  renameReferenceItem,
  unarchiveReferenceItem,
  type ReferenceItem,
} from '../../domain/entities/ReferenceItem';
import * as referenceItemModule from '../../domain/entities/ReferenceItem';
import { ValidationError } from '../../domain/errors/ValidationError';

const ID_A = '0b6f6c62-3f4e-4d5a-9a43-7c1d2e3f4a5b';
const ID_B = '1c7a7d73-4a5f-4e6b-8b54-8d2e3f4a5b6c';

function item(overrides: Partial<Parameters<typeof createReferenceItem>[0]> = {}): ReferenceItem {
  return createReferenceItem({ id: ID_A, label: 'PC', sortOrder: 0, ...overrides });
}

describe('createReferenceItem', () => {
  it('creates a non-archived item with a trimmed label', () => {
    expect(item({ label: '  Steam  ' })).toEqual({ id: ID_A, label: 'Steam', archived: false, sortOrder: 0 });
  });

  it('keeps an explicit archived flag', () => {
    expect(item({ archived: true }).archived).toBe(true);
  });

  it.each(['', 'not-a-uuid', '0b6f6c62-3f4e-1d5a-9a43-7c1d2e3f4a5b'])('rejects the id %j', (id) => {
    expect(() => item({ id })).toThrow(ValidationError);
  });

  it.each(['', '   '])('rejects the empty label %j', (label) => {
    expect(() => item({ label })).toThrow(ValidationError);
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects the sort order %d', (sortOrder) => {
    expect(() => item({ sortOrder })).toThrow(ValidationError);
  });
});

describe('renameReferenceItem', () => {
  it('returns a renamed copy with a trimmed label', () => {
    const original = item();
    const renamed = renameReferenceItem(original, ' Windows ');
    expect(renamed).toEqual({ ...original, label: 'Windows' });
    expect(original.label).toBe('PC');
  });

  it('rejects an empty label', () => {
    expect(() => renameReferenceItem(item(), '  ')).toThrow(ValidationError);
  });
});

describe('archiving', () => {
  it('archives and unarchives without touching the input', () => {
    const original = item();
    const archived = archiveReferenceItem(original);
    expect(archived.archived).toBe(true);
    expect(original.archived).toBe(false);
    expect(unarchiveReferenceItem(archived)).toEqual(original);
  });
});

describe('assertUniqueLabel', () => {
  const list = [item({ id: ID_A, label: 'PC' }), item({ id: ID_B, label: 'Médiéval', archived: true })];

  it('accepts a new label', () => {
    expect(() => assertUniqueLabel(list, 'Switch')).not.toThrow();
  });

  it.each(['PC', 'pc', ' Pc ', 'MÉDIÉVAL'])('refuses %j, already in the list ignoring case', (label) => {
    expect(() => assertUniqueLabel(list, label)).toThrow(ValidationError);
  });

  it('counts archived entries', () => {
    expect(() => assertUniqueLabel(list, 'médiéval')).toThrow(ValidationError);
  });

  it('treats accents as different letters', () => {
    expect(() => assertUniqueLabel(list, 'Medieval')).not.toThrow();
  });

  it('lets an item keep its own label when renamed', () => {
    expect(() => assertUniqueLabel(list, 'pc', ID_A)).not.toThrow();
    expect(() => assertUniqueLabel(list, 'pc', ID_B)).toThrow(ValidationError);
  });
});

describe('no deletion', () => {
  it('exposes no function that deletes or removes an item', () => {
    const names = Object.keys(referenceItemModule);
    expect(names.filter((name) => /delete|remove/i.test(name))).toEqual([]);
  });
});
