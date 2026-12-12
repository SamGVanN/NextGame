/*
 * Reference list use case tests: list, add, rename, archive, unarchive, reorder
 */

import { describe, it, expect } from 'vitest';
import { REFERENCE_LIST_NAMES } from '../../../application/dependencies';
import { makeAddReferenceItem } from '../../../application/use-cases/addReferenceItem.useCase';
import {
  makeArchiveReferenceItem,
  makeUnarchiveReferenceItem,
} from '../../../application/use-cases/archiveReferenceItem.useCase';
import { makeListReferenceItems } from '../../../application/use-cases/listReferenceItems.useCase';
import { makeRenameReferenceItem } from '../../../application/use-cases/renameReferenceItem.useCase';
import { makeReorderReferenceItems } from '../../../application/use-cases/reorderReferenceItems.useCase';
import { createReferenceItem } from '../../../domain/entities/ReferenceItem';
import { NotFoundError } from '../../../domain/errors/NotFoundError';
import { InMemoryReferenceListRepository } from '../../fakes/InMemoryReferenceListRepository';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { GENRE_ACTION, GENRE_RPG, PLATFORM_PC, SOURCE_STEAM } from '../../domain/gameFactory';
import {
  GENRE_ARCHIVED,
  PLATFORM_ARCHIVED,
  PLATFORM_SWITCH,
  createTestDependencies,
  generatedId,
  testId,
} from '../testDependencies';

/** Labels of every entry of the platform list, in display order */
async function platformLabels(deps: ReturnType<typeof createTestDependencies>): Promise<string[]> {
  return (await deps.platforms.findAll({ includeArchived: true })).map((item) => item.label);
}

describe('listReferenceItems', () => {
  it('lists the entries offered, or every entry with the archived ones', async () => {
    const list = makeListReferenceItems(createTestDependencies());
    const offered = await list({ list: 'platforms', includeArchived: false });
    expect(offered.map((item) => item.label)).toEqual(['PC', 'Switch']);
    const all = await list({ list: 'genres', includeArchived: true });
    expect(all.map((item) => item.id)).toEqual([GENRE_RPG, GENRE_ACTION, GENRE_ARCHIVED]);
  });

  it('refuses an unknown list', async () => {
    const list = makeListReferenceItems(createTestDependencies());
    // `as`: invalid input on purpose
    await expect(list({ list: 'consoles', includeArchived: true } as never)).rejects.toThrow(ValidationError);
  });
});

describe('addReferenceItem', () => {
  it.each(REFERENCE_LIST_NAMES)('adds a trimmed entry at the end of %s', async (list) => {
    const deps = createTestDependencies();
    // The test lists are numbered 0..N-1
    const size = (await deps[list].findAll({ includeArchived: true })).length;
    const added = await makeAddReferenceItem(deps)({ list, label: '  Nouveau  ' });
    expect(added).toEqual({ id: generatedId(1), label: 'Nouveau', archived: false, sortOrder: size });
    const all = await deps[list].findAll({ includeArchived: true });
    expect(all.at(-1)).toEqual(added);
  });

  it('starts an empty list at sort order 0, and goes after the highest sort order', async () => {
    const deps = { ...createTestDependencies(), platforms: new InMemoryReferenceListRepository() };
    const add = makeAddReferenceItem(deps);
    expect((await add({ list: 'platforms', label: 'PC' })).sortOrder).toBe(0);
    await deps.platforms.save(createReferenceItem({ id: testId(50), label: 'Switch', sortOrder: 7 }));
    expect((await add({ list: 'platforms', label: 'Xbox' })).sortOrder).toBe(8);
  });

  it.each([
    { name: 'an existing label in another case', label: 'pc' },
    { name: 'the label of an archived entry', label: 'DREAMCAST' },
    { name: 'an empty label', label: '   ' },
  ])('refuses $name and saves nothing', async ({ label }) => {
    const deps = createTestDependencies();
    await expect(makeAddReferenceItem(deps)({ list: 'platforms', label })).rejects.toThrow(ValidationError);
    expect(await platformLabels(deps)).toEqual(['PC', 'Switch', 'Dreamcast']);
  });

  it('accepts a label that differs only by its accents', async () => {
    const deps = createTestDependencies();
    await makeAddReferenceItem(deps)({ list: 'genres', label: 'Zômbies' });
    expect((await deps.genres.findAll({ includeArchived: true })).map((item) => item.label)).toContain('Zômbies');
  });
});

describe('renameReferenceItem', () => {
  it('renames an entry, archived or not, and may change only its case', async () => {
    const deps = createTestDependencies();
    const rename = makeRenameReferenceItem(deps);
    expect(await rename({ list: 'platforms', id: PLATFORM_PC, label: ' Windows ' })).toMatchObject({ label: 'Windows' });
    await rename({ list: 'platforms', id: PLATFORM_SWITCH, label: 'SWITCH' });
    await rename({ list: 'platforms', id: PLATFORM_ARCHIVED, label: 'Sega Dreamcast' });
    expect(await platformLabels(deps)).toEqual(['Windows', 'SWITCH', 'Sega Dreamcast']);
  });

  it('refuses the label of another entry, archived ones included', async () => {
    const deps = createTestDependencies();
    const rename = makeRenameReferenceItem(deps);
    await expect(rename({ list: 'platforms', id: PLATFORM_PC, label: 'switch' })).rejects.toThrow(ValidationError);
    await expect(rename({ list: 'platforms', id: PLATFORM_PC, label: 'Dreamcast' })).rejects.toThrow(ValidationError);
    expect(await platformLabels(deps)).toEqual(['PC', 'Switch', 'Dreamcast']);
  });

  it('refuses an entry of another list or an unknown one', async () => {
    const rename = makeRenameReferenceItem(createTestDependencies());
    await expect(rename({ list: 'platforms', id: SOURCE_STEAM, label: 'X' })).rejects.toThrow(NotFoundError);
    await expect(rename({ list: 'genres', id: testId(900), label: 'X' })).rejects.toThrow(NotFoundError);
  });
});

describe('archiveReferenceItem and unarchiveReferenceItem', () => {
  it('archives an entry, which is no longer offered, then unarchives it', async () => {
    const deps = createTestDependencies();
    const list = makeListReferenceItems(deps);
    const archivedItem = await makeArchiveReferenceItem(deps)({ list: 'sources', id: SOURCE_STEAM });
    expect(archivedItem.archived).toBe(true);
    expect(await list({ list: 'sources', includeArchived: false })).toEqual([]);

    await makeUnarchiveReferenceItem(deps)({ list: 'sources', id: SOURCE_STEAM });
    expect((await list({ list: 'sources', includeArchived: false })).map((item) => item.id)).toEqual([SOURCE_STEAM]);
  });

  it('refuses an unknown entry', async () => {
    const deps = createTestDependencies();
    await expect(makeArchiveReferenceItem(deps)({ list: 'genres', id: testId(900) })).rejects.toThrow(NotFoundError);
    await expect(makeUnarchiveReferenceItem(deps)({ list: 'genres', id: PLATFORM_PC })).rejects.toThrow(NotFoundError);
  });
});

describe('reorderReferenceItems', () => {
  it('gives each entry its position as sort order, archived entries included', async () => {
    const deps = createTestDependencies();
    const reordered = await makeReorderReferenceItems(deps)({
      list: 'platforms',
      orderedIds: [PLATFORM_ARCHIVED, PLATFORM_PC, PLATFORM_SWITCH],
    });
    expect(reordered.map((item) => [item.label, item.sortOrder])).toEqual([['Dreamcast', 0], ['PC', 1], ['Switch', 2]]);
    expect(await platformLabels(deps)).toEqual(['Dreamcast', 'PC', 'Switch']);
  });

  it.each([
    { name: 'a duplicate id', orderedIds: [PLATFORM_PC, PLATFORM_PC, PLATFORM_SWITCH], error: ValidationError },
    { name: 'a missing entry', orderedIds: [PLATFORM_SWITCH, PLATFORM_PC], error: ValidationError },
    { name: 'an id of another list', orderedIds: [PLATFORM_SWITCH, PLATFORM_PC, GENRE_RPG], error: NotFoundError },
  ])('refuses $name and changes nothing', async ({ orderedIds, error }) => {
    const deps = createTestDependencies();
    await expect(makeReorderReferenceItems(deps)({ list: 'platforms', orderedIds })).rejects.toThrow(error);
    expect(await platformLabels(deps)).toEqual(['PC', 'Switch', 'Dreamcast']);
  });

  it('changes nothing when the repository fails', async () => {
    const deps = createTestDependencies();
    deps.platforms.failNext('saveAll');
    const reordering = makeReorderReferenceItems(deps)({
      list: 'platforms',
      orderedIds: [PLATFORM_SWITCH, PLATFORM_PC, PLATFORM_ARCHIVED],
    });
    await expect(reordering).rejects.toThrow('Simulated saveAll failure');
    expect(await platformLabels(deps)).toEqual(['PC', 'Switch', 'Dreamcast']);
  });
});
