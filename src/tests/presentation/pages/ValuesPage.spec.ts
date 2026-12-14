/*
 * Values page (platforms, sources, genres), reached from the Lists page: each list in its order,
 * no deletion, and every change offered at once in the sheets and the filters. The real use cases
 * run on the fakes; the Lists and Ranking pages are shown with it to see a change reach them.
 */

import { fireEvent, screen, waitFor, within } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import { EN } from '../../../presentation/i18n/en';
import ListsPage from '../../../presentation/pages/ListsPage.svelte';
import RankingPage from '../../../presentation/pages/RankingPage.svelte';
import ValuesPage from '../../../presentation/pages/ValuesPage.svelte';
import { PLATFORM_PC } from '../../domain/gameFactory';
import { PLATFORM_SWITCH, collection, storedGame } from '../../application/testDependencies';
import { dragInList, renderPages } from './pageTest';

const L = EN.values;

const ready = () => within(screen.getByRole('list', { name: L.names.platforms })).getByText('PC');

/** The values shown in a list of the page, in order */
function values(name: string): string[] {
  return within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((item) => item.querySelector('span')?.textContent?.trim() ?? '');
}

/** The editor of one list */
function editor(list: 'platforms' | 'sources' | 'genres') {
  return within(screen.getByRole('region', { name: L.names[list] }));
}

async function addValue(list: 'platforms' | 'sources' | 'genres', label: string): Promise<void> {
  await fireEvent.input(editor(list).getByLabelText(L.newValue(L.names[list])), { target: { value: label } });
  await fireEvent.click(editor(list).getByRole('button', { name: L.add }));
}

/** Opens the sheet of a game from its card in the Lists page (the ranking has a button too) */
async function openSheet(title: string): Promise<HTMLElement> {
  await fireEvent.click(card(title));
  return screen.getByRole('dialog', { name: title });
}

/** The card of a game in the Lists page */
function card(title: string): HTMLElement {
  return screen.getAllByRole('button', { name: EN.lists.open(title) })[0]!;
}

/** The values a drop-down list of the sheet offers, without its "None" entry */
function optionLabels(sheet: HTMLElement, label: string): string[] {
  return [...within(sheet).getByLabelText<HTMLSelectElement>(label).options]
    .filter((option) => option.value !== '')
    .map((option) => option.text);
}

/** The values offered by a filter of the ranking */
function filterChoices(group: string): string[] {
  const filters = within(screen.getByRole('region', { name: EN.ranking.filters.label }));
  return within(filters.getByRole('group', { name: group }))
    .getAllByRole('checkbox')
    .map((box) => box.closest('label')?.textContent?.trim() ?? '');
}

describe('Values page', () => {
  it('has its title and a way back to Lists', async () => {
    await renderPages([ValuesPage], [], ready);
    expect(screen.getByRole('heading', { level: 1, name: EN.pages.values.title })).toBeTruthy();
    expect(screen.getByRole('link', { name: L.back }).getAttribute('href')).toBe('/');
  });
});

describe('Values page: lists of values', () => {
  it('shows each list in its order, the archived values apart', async () => {
    await renderPages([ValuesPage], [], ready);
    expect(values(L.names.platforms)).toEqual(['PC', 'Switch']);
    expect(values(L.names.sources)).toEqual(['Steam']);
    expect(values(L.names.genres)).toEqual(['RPG', 'Action']);
    expect(values(L.archivedTitle(L.names.platforms, 1))).toEqual(['Dreamcast']);
    expect(values(L.archivedTitle(L.names.sources, 1))).toEqual(['Origin']);
    expect(values(L.archivedTitle(L.names.genres, 1))).toEqual(['Zombies']);
  });

  it('offers no way to delete a value: only rename, archive, unarchive, add and reorder', async () => {
    await renderPages([ValuesPage], collection(), ready);
    const lists = screen.getByRole('main');
    expect(within(lists).queryAllByRole('button', { name: /delete|remove/i })).toEqual([]);
    const labels = new Set(within(lists).getAllByRole('button').map((button) => button.textContent?.trim()));
    expect([...labels].sort()).toEqual([L.add, L.archive, L.rename, L.unarchive].sort());
  });

  it('adds a value at the end of its list, offered at once in the sheets and the filters', async () => {
    const { deps } = await renderPages([ValuesPage, ListsPage, RankingPage], collection(), ready);
    await addValue('platforms', 'Xbox');
    await waitFor(() => expect(values(L.names.platforms)).toEqual(['PC', 'Switch', 'Xbox']));
    expect(screen.getByText(L.added('Xbox'))).toBeTruthy();
    expect(editor('platforms').getByLabelText<HTMLInputElement>(L.newValue(L.names.platforms)).value).toBe('');
    expect((await deps.platforms.findAll({ includeArchived: false })).map((item) => item.label)).toEqual([
      'PC',
      'Switch',
      'Xbox',
    ]);
    expect(optionLabels(await openSheet('Game 2'), EN.fields.platform)).toEqual(['PC', 'Switch', 'Xbox']);
  });

  it('cannot add an empty value, and refuses a name the list already has, with what to do', async () => {
    const { logger } = await renderPages([ValuesPage], [], ready);
    const add = editor('genres').getByRole<HTMLButtonElement>('button', { name: L.add });
    expect(add.disabled).toBe(true);
    await addValue('genres', 'zombies');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain(L.nameRefused.message));
    expect(screen.getByRole('alert').textContent).toContain(L.nameRefused.action);
    expect(values(L.names.genres)).toEqual(['RPG', 'Action']);
    expect(logger.entries.map((entry) => entry.level)).toEqual(['info']);
  });

  it('renames a value: the cards, the sheets and the filters show the new name at once', async () => {
    const { deps } = await renderPages([ValuesPage, ListsPage, RankingPage], collection(), ready);
    await fireEvent.click(editor('platforms').getByRole('button', { name: L.renameAction('PC') }));
    await fireEvent.input(editor('platforms').getByLabelText(L.renameLabel('PC')), { target: { value: 'Windows' } });
    await fireEvent.click(editor('platforms').getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(values(L.names.platforms)).toEqual(['Windows', 'Switch']));
    expect(screen.getByText(L.renamed('Windows'))).toBeTruthy();
    expect((await deps.platforms.findById(PLATFORM_PC))?.label).toBe('Windows');
    expect(card('Game 1').textContent).toContain('Windows');
    expect(filterChoices(EN.fields.platform)).toEqual([EN.ranking.filters.noPlatform, 'Windows', 'Switch']);
    const sheet = await openSheet('Game 1');
    expect(optionLabels(sheet, EN.fields.platform)).toEqual(['Windows', 'Switch']);
  });

  it('keeps the name when the renaming is cancelled', async () => {
    const { deps } = await renderPages([ValuesPage], [], ready);
    await fireEvent.click(editor('sources').getByRole('button', { name: L.renameAction('Steam') }));
    await fireEvent.input(editor('sources').getByLabelText(L.renameLabel('Steam')), { target: { value: 'Valve' } });
    await fireEvent.click(editor('sources').getByRole('button', { name: EN.common.cancel }));
    expect(values(L.names.sources)).toEqual(['Steam']);
    expect((await deps.sources.findAll({ includeArchived: true })).map((item) => item.label)).toEqual(['Steam', 'Origin']);
  });

  it('keeps the renaming open with the name typed when it is refused', async () => {
    await renderPages([ValuesPage], [], ready);
    await fireEvent.click(editor('platforms').getByRole('button', { name: L.renameAction('Switch') }));
    await fireEvent.input(editor('platforms').getByLabelText(L.renameLabel('Switch')), { target: { value: 'pc' } });
    await fireEvent.click(editor('platforms').getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain(L.nameRefused.message));
    expect(editor('platforms').getByLabelText<HTMLInputElement>(L.renameLabel('Switch')).value).toBe('pc');
  });

  it('archives a value: no longer offered to the other games nor in the filters, kept by the game that uses it', async () => {
    const games = [...collection(), storedGame(30, { title: 'On Switch', platformId: PLATFORM_SWITCH, owned: false })];
    const { deps } = await renderPages([ValuesPage, ListsPage, RankingPage], games, ready);
    await fireEvent.click(editor('platforms').getByRole('button', { name: L.archiveAction('Switch') }));
    await waitFor(() => expect(values(L.names.platforms)).toEqual(['PC']));
    expect(screen.getByText(L.archivedDone('Switch'))).toBeTruthy();
    expect(values(L.archivedTitle(L.names.platforms, 2))).toEqual(['Switch', 'Dreamcast']);
    expect((await deps.platforms.findById(PLATFORM_SWITCH))?.archived).toBe(true);
    // Still used by "On Switch": the filter keeps it, marked archived
    expect(filterChoices(EN.fields.platform)).toEqual([EN.ranking.filters.noPlatform, 'PC', EN.common.archived('Switch')]);
    expect(optionLabels(await openSheet('Game 2'), EN.fields.platform)).toEqual(['PC']);
    await fireEvent.click(screen.getByRole('button', { name: EN.common.cancel }));
    expect(optionLabels(await openSheet('On Switch'), EN.fields.platform)).toEqual(['PC', EN.common.archived('Switch')]);
  });

  it('unarchives a value: it is offered again, at the end of the active ones', async () => {
    await renderPages([ValuesPage, ListsPage], collection(), ready);
    await fireEvent.click(screen.getByRole('button', { name: L.unarchiveAction('Dreamcast') }));
    await waitFor(() => expect(values(L.names.platforms)).toEqual(['PC', 'Switch', 'Dreamcast']));
    expect(screen.getByText(L.unarchivedDone('Dreamcast'))).toBeTruthy();
    expect(screen.queryByRole('list', { name: L.archivedTitle(L.names.platforms, 1) })).toBeNull();
    expect(optionLabels(await openSheet('Game 2'), EN.fields.platform)).toEqual(['PC', 'Switch', 'Dreamcast']);
  });

  it('reorders a list by drag and drop: the sheets follow the new order', async () => {
    const { deps } = await renderPages([ValuesPage, ListsPage], collection(), ready);
    dragInList(L.names.genres, 1, 0);
    await waitFor(() => expect(values(L.names.genres)).toEqual(['Action', 'RPG']));
    const stored = await deps.genres.findAll({ includeArchived: true });
    expect(stored.map((item) => [item.label, item.sortOrder])).toEqual([
      ['Action', 0],
      ['RPG', 1],
      ['Zombies', 2],
    ]);
    const sheet = await openSheet('Game 2');
    const genres = within(within(sheet).getByRole('group', { name: EN.fields.genres })).getAllByRole('checkbox');
    expect(genres.map((box) => box.closest('label')?.textContent?.trim())).toEqual(['Action', 'RPG']);
  });

  it('says when a list has no active value', async () => {
    const { deps } = await renderPages([ValuesPage], [], ready);
    await fireEvent.click(editor('sources').getByRole('button', { name: L.archiveAction('Steam') }));
    await waitFor(() => expect(editor('sources').getByText(L.empty)).toBeTruthy());
    expect((await deps.sources.findAll({ includeArchived: false }))).toEqual([]);
  });
});

