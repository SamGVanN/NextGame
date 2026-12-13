/*
 * Settings page: the lists of values (no deletion), the access to the APIs with their test, the
 * data (export, import, automatic backups) and the version. The real use cases run on the fakes;
 * the Lists and Ranking pages are shown with it to see a change reach the sheets and the filters.
 */

import { fireEvent, screen, waitFor, within } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { autoBackupName } from '../../../application/services/autoBackup.service';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { formatDateTime } from '../../../presentation/format/backup';
import { EN } from '../../../presentation/i18n/en';
import { RAWG_API_KEY_PAGE, RAWG_HOME, TWITCH_CONSOLE } from '../../../presentation/links';
import ListsPage from '../../../presentation/pages/ListsPage.svelte';
import RankingPage from '../../../presentation/pages/RankingPage.svelte';
import SettingsPage from '../../../presentation/pages/SettingsPage.svelte';
import { PLATFORM_PC, rank } from '../../domain/gameFactory';
import { NOW, PLATFORM_SWITCH, collection, storedGame } from '../../application/testDependencies';
import { TEST_DATA_FOLDER, TEST_VERSION, startTestApplication } from '../startedApp';
import { dragInList, renderPages, renderStarted } from './pageTest';

const L = EN.settings.lists;
const API = EN.settings.api;
const DATA = EN.settings.data;

const ready = () => within(screen.getByRole('list', { name: L.names.platforms })).getByText('PC');

/** The values shown in a list of the settings, in order */
function values(name: string): string[] {
  return within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((item) => item.querySelector('span')?.textContent?.trim() ?? '');
}

/** The section of the page with this heading */
function section(name: string) {
  return within(screen.getByRole('region', { name }));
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

function optionLabels(sheet: HTMLElement, label: string): string[] {
  return [...within(sheet).getByLabelText<HTMLSelectElement>(label).options].map((option) => option.text);
}

/** The values offered by a filter of the ranking */
function filterChoices(group: string): string[] {
  const filters = within(screen.getByRole('region', { name: EN.ranking.filters.label }));
  return within(filters.getByRole('group', { name: group }))
    .getAllByRole('checkbox')
    .map((box) => box.closest('label')?.textContent?.trim() ?? '');
}

describe('Settings page: lists of values', () => {
  it('shows each list in its order, the archived values apart', async () => {
    await renderPages([SettingsPage], [], ready);
    expect(values(L.names.platforms)).toEqual(['PC', 'Switch']);
    expect(values(L.names.sources)).toEqual(['Steam']);
    expect(values(L.names.genres)).toEqual(['RPG', 'Action']);
    expect(values(L.archivedTitle(L.names.platforms, 1))).toEqual(['Dreamcast']);
    expect(values(L.archivedTitle(L.names.sources, 1))).toEqual(['Origin']);
    expect(values(L.archivedTitle(L.names.genres, 1))).toEqual(['Zombies']);
  });

  it('offers no way to delete a value: only rename, archive, unarchive, add and reorder', async () => {
    await renderPages([SettingsPage], collection(), ready);
    const lists = screen.getByRole('region', { name: EN.settings.sections.lists });
    expect(within(lists).queryAllByRole('button', { name: /delete|remove/i })).toEqual([]);
    const labels = new Set(within(lists).getAllByRole('button').map((button) => button.textContent?.trim()));
    expect([...labels].sort()).toEqual([L.add, L.archive, L.rename, L.unarchive].sort());
  });

  it('adds a value at the end of its list, offered at once in the sheets and the filters', async () => {
    const { deps } = await renderPages([SettingsPage, ListsPage, RankingPage], collection(), ready);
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
    const { logger } = await renderPages([SettingsPage], [], ready);
    const add = editor('genres').getByRole<HTMLButtonElement>('button', { name: L.add });
    expect(add.disabled).toBe(true);
    await addValue('genres', 'zombies');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain(L.nameRefused.message));
    expect(screen.getByRole('alert').textContent).toContain(L.nameRefused.action);
    expect(values(L.names.genres)).toEqual(['RPG', 'Action']);
    expect(logger.entries.map((entry) => entry.level)).toEqual(['info']);
  });

  it('renames a value: the cards, the sheets and the filters show the new name at once', async () => {
    const { deps } = await renderPages([SettingsPage, ListsPage, RankingPage], collection(), ready);
    await fireEvent.click(editor('platforms').getByRole('button', { name: L.renameAction('PC') }));
    await fireEvent.input(editor('platforms').getByLabelText(L.renameLabel('PC')), { target: { value: 'Windows' } });
    await fireEvent.click(editor('platforms').getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(values(L.names.platforms)).toEqual(['Windows', 'Switch']));
    expect(screen.getByText(L.renamed('Windows'))).toBeTruthy();
    expect((await deps.platforms.findById(PLATFORM_PC))?.label).toBe('Windows');
    expect(card('Game 1').textContent).toContain('Windows');
    expect(filterChoices(EN.fields.platform)).toEqual(['Windows', 'Switch']);
    const sheet = await openSheet('Game 1');
    expect(optionLabels(sheet, EN.fields.platform)).toEqual(['Windows', 'Switch']);
  });

  it('keeps the name when the renaming is cancelled', async () => {
    const { deps } = await renderPages([SettingsPage], [], ready);
    await fireEvent.click(editor('sources').getByRole('button', { name: L.renameAction('Steam') }));
    await fireEvent.input(editor('sources').getByLabelText(L.renameLabel('Steam')), { target: { value: 'Valve' } });
    await fireEvent.click(editor('sources').getByRole('button', { name: EN.common.cancel }));
    expect(values(L.names.sources)).toEqual(['Steam']);
    expect((await deps.sources.findAll({ includeArchived: true })).map((item) => item.label)).toEqual(['Steam', 'Origin']);
  });

  it('keeps the renaming open with the name typed when it is refused', async () => {
    await renderPages([SettingsPage], [], ready);
    await fireEvent.click(editor('platforms').getByRole('button', { name: L.renameAction('Switch') }));
    await fireEvent.input(editor('platforms').getByLabelText(L.renameLabel('Switch')), { target: { value: 'pc' } });
    await fireEvent.click(editor('platforms').getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain(L.nameRefused.message));
    expect(editor('platforms').getByLabelText<HTMLInputElement>(L.renameLabel('Switch')).value).toBe('pc');
  });

  it('archives a value: no longer offered to the other games nor in the filters, kept by the game that uses it', async () => {
    const games = [...collection(), storedGame(30, { title: 'On Switch', platformId: PLATFORM_SWITCH, owned: false })];
    const { deps } = await renderPages([SettingsPage, ListsPage, RankingPage], games, ready);
    await fireEvent.click(editor('platforms').getByRole('button', { name: L.archiveAction('Switch') }));
    await waitFor(() => expect(values(L.names.platforms)).toEqual(['PC']));
    expect(screen.getByText(L.archivedDone('Switch'))).toBeTruthy();
    expect(values(L.archivedTitle(L.names.platforms, 2))).toEqual(['Switch', 'Dreamcast']);
    expect((await deps.platforms.findById(PLATFORM_SWITCH))?.archived).toBe(true);
    // Still used by "On Switch": the filter keeps it, marked archived
    expect(filterChoices(EN.fields.platform)).toEqual(['PC', EN.common.archived('Switch')]);
    expect(optionLabels(await openSheet('Game 2'), EN.fields.platform)).toEqual(['PC']);
    await fireEvent.click(screen.getByRole('button', { name: EN.common.cancel }));
    expect(optionLabels(await openSheet('On Switch'), EN.fields.platform)).toEqual(['PC', EN.common.archived('Switch')]);
  });

  it('unarchives a value: it is offered again, at the end of the active ones', async () => {
    await renderPages([SettingsPage, ListsPage], collection(), ready);
    await fireEvent.click(screen.getByRole('button', { name: L.unarchiveAction('Dreamcast') }));
    await waitFor(() => expect(values(L.names.platforms)).toEqual(['PC', 'Switch', 'Dreamcast']));
    expect(screen.getByText(L.unarchivedDone('Dreamcast'))).toBeTruthy();
    expect(screen.queryByRole('list', { name: L.archivedTitle(L.names.platforms, 1) })).toBeNull();
    expect(optionLabels(await openSheet('Game 2'), EN.fields.platform)).toEqual(['PC', 'Switch', 'Dreamcast']);
  });

  it('reorders a list by drag and drop: the sheets follow the new order', async () => {
    const { deps } = await renderPages([SettingsPage, ListsPage], collection(), ready);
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
    const { deps } = await renderPages([SettingsPage], [], ready);
    await fireEvent.click(editor('sources').getByRole('button', { name: L.archiveAction('Steam') }));
    await waitFor(() => expect(editor('sources').getByText(L.empty)).toBeTruthy());
    expect((await deps.sources.findAll({ includeArchived: false }))).toEqual([]);
  });
});

describe('Settings page: access to the APIs', () => {
  it('shows the saved keys and where they are stored, in clear', async () => {
    const started = startTestApplication();
    await started.deps.settings.save({ ...started.deps.settings.current(), rawgApiKey: 'rawg-key' });
    await renderStarted([SettingsPage], started, ready);
    const api = section(EN.settings.sections.api);
    await waitFor(() => expect(api.getByLabelText<HTMLInputElement>(API.rawgKey).value).toBe('rawg-key'));
    expect(api.getByLabelText<HTMLInputElement>(API.igdbClientId).value).toBe('');
    expect(api.getByText(API.storage(TEST_DATA_FOLDER))).toBeTruthy();
    expect(api.getByText(API.storage(TEST_DATA_FOLDER)).textContent).toContain('in clear');
  });

  it('saves the keys; the tests wait until the changes are saved', async () => {
    const { deps } = await renderPages([SettingsPage], [], ready);
    const api = section(EN.settings.sections.api);
    const save = api.getByRole<HTMLButtonElement>('button', { name: EN.common.save });
    await waitFor(() => expect(api.getByLabelText<HTMLInputElement>(API.rawgKey).disabled).toBe(false));
    expect(save.disabled).toBe(true);
    await fireEvent.input(api.getByLabelText(API.rawgKey), { target: { value: ' rawg-key ' } });
    await fireEvent.input(api.getByLabelText(API.igdbClientId), { target: { value: 'client' } });
    await fireEvent.input(api.getByLabelText(API.igdbClientSecret), { target: { value: 'secret' } });
    expect(api.getByText(API.saveFirst)).toBeTruthy();
    expect(api.getByRole<HTMLButtonElement>('button', { name: API.test('RAWG') }).disabled).toBe(true);
    expect(api.getByRole<HTMLButtonElement>('button', { name: API.test('IGDB') }).disabled).toBe(true);
    await fireEvent.click(save);
    await waitFor(() => expect(screen.getByText(API.saved)).toBeTruthy());
    expect(deps.settings.current()).toMatchObject({ rawgApiKey: 'rawg-key', igdbClientId: 'client', igdbClientSecret: 'secret' });
    expect(api.getByLabelText<HTMLInputElement>(API.rawgKey).value).toBe('rawg-key');
    expect(api.queryByText(API.saveFirst)).toBeNull();
    expect(api.getByRole<HTMLButtonElement>('button', { name: API.test('RAWG') }).disabled).toBe(false);
  });

  it.each([
    ['a valid key', null, 'ok'],
    ['an invalid key', new ProviderError('rawg', 'invalid_credentials', 'RAWG answered HTTP 401: The API key is not found'), 'invalid_credentials'],
    ['no network', new ProviderError('rawg', 'network_error', 'RAWG could not be reached: error sending request'), 'network_error'],
    ['no key', new ProviderError('rawg', 'not_configured', 'No RAWG API key'), 'not_configured'],
    ['an answer it does not understand', new ProviderError('rawg', 'unexpected_response', 'RAWG answered HTTP 500'), 'unexpected_response'],
  ] as const)('tells %s apart when RAWG is tested', async (_case, failure, status) => {
    const { deps } = await renderPages([SettingsPage], [], ready);
    if (failure !== null) deps.rawg.failNext(failure);
    const api = section(EN.settings.sections.api);
    await fireEvent.click(api.getByRole('button', { name: API.test('RAWG') }));
    const result = await api.findByRole('status', { name: API.test('RAWG') });
    expect(result.dataset['status']).toBe(status);
    expect(result.textContent).toContain(API.result[status]('RAWG'));
    if (failure !== null) expect(result.textContent).toContain(failure.message);
    expect(deps.rawg.searches).toEqual(['Tetris']);
    expect(api.queryByRole('status', { name: API.test('IGDB') })).toBeNull();
  });

  it('tests IGDB on its own', async () => {
    const { deps } = await renderPages([SettingsPage], [], ready);
    deps.igdb.failNext(new ProviderError('igdb', 'invalid_credentials', 'Twitch refused the credentials'));
    const api = section(EN.settings.sections.api);
    await fireEvent.click(api.getByRole('button', { name: API.test('IGDB') }));
    const result = await api.findByRole('status', { name: API.test('IGDB') });
    expect(result.textContent).toContain(API.result.invalid_credentials('IGDB'));
    expect(deps.rawg.searches).toEqual([]);
  });

  it('opens the RAWG key page and the Twitch console in the browser', async () => {
    const { links } = await renderPages([SettingsPage], [], ready);
    await fireEvent.click(screen.getByRole('link', { name: API.getRawgKey }));
    await fireEvent.click(screen.getByRole('link', { name: API.twitchConsole }));
    await waitFor(() => expect(links.opened).toEqual([RAWG_API_KEY_PAGE, TWITCH_CONSOLE]));
  });

  it('says what to do with a damaged settings file, and lets the user enter the keys again', async () => {
    const started = startTestApplication();
    started.deps.settings.breakFile(new ValidationError('The settings file is damaged: rawgApiKey: Expected string'));
    await renderStarted([SettingsPage], started, () => screen.getByRole('alert'));
    expect(screen.getByRole('alert').textContent).toContain(API.damaged.message);
    expect(screen.getByRole('alert').textContent).toContain(API.damaged.action);
    const api = section(EN.settings.sections.api);
    await fireEvent.input(api.getByLabelText(API.rawgKey), { target: { value: 'new-key' } });
    await fireEvent.click(api.getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(started.deps.settings.current().rawgApiKey).toBe('new-key'));
  });
});

describe('Settings page: data', () => {
  const data = () => section(EN.settings.sections.data);

  it('exports the library to the file chosen in the native dialog', async () => {
    const { deps, files } = await renderPages([SettingsPage], collection(), ready);
    files.willSaveTo('C:/Users/me/Desktop/my-games.json');
    await fireEvent.click(data().getByRole('button', { name: DATA.export }));
    await waitFor(() => expect(screen.getByText(DATA.exported('C:/Users/me/Desktop/my-games.json'))).toBeTruthy());
    expect(files.proposedNames).toHaveLength(1);
    expect(deps.backupFile.written('C:/Users/me/Desktop/my-games.json')?.games).toHaveLength(6);
  });

  it('says when there is no automatic backup yet', async () => {
    await renderPages([SettingsPage], [], ready);
    expect(await data().findByText(DATA.noAutoBackup)).toBeTruthy();
  });

  it('warns before an import, and does nothing when the warning is cancelled', async () => {
    const { files, deps } = await renderPages([SettingsPage], collection(), ready);
    await fireEvent.click(data().getByRole('button', { name: DATA.import }));
    const warning = screen.getByRole('dialog', { name: DATA.importConfirm.title });
    expect(warning.textContent).toContain('All your current data will be replaced. An automatic backup will be made first.');
    await fireEvent.click(within(warning).getByRole('button', { name: EN.common.cancel }));
    expect(files.opens).toBe(0);
    expect(deps.backups.names()).toEqual([]);
  });

  it('imports after the warning: an automatic backup of the current library first, then everything shows the new one', async () => {
    const { files, deps } = await renderPages([SettingsPage, ListsPage, RankingPage], collection(), ready);
    const other = { ...(await deps.snapshots.readAll()), games: [storedGame(99, { title: 'Imported', manualRank: rank(1) })] };
    deps.backupFile.put('C:/backup.json', other);
    files.willOpen('C:/backup.json');
    await fireEvent.input(screen.getByLabelText(EN.ranking.filters.search), { target: { value: 'Game' } });
    await fireEvent.click(data().getByRole('button', { name: DATA.import }));
    await fireEvent.click(screen.getByRole('button', { name: DATA.importConfirm.confirm }));
    const auto = autoBackupName(NOW);
    await waitFor(() => expect(screen.getByText(DATA.replaced(auto))).toBeTruthy());
    expect(files.opens).toBe(1);
    await waitFor(() => expect(card('Imported')).toBeTruthy());
    expect(screen.queryAllByRole('button', { name: EN.lists.open('Game 1') })).toEqual([]);
    // The filters are cleared: the new library may not have what they named
    expect(screen.getByLabelText<HTMLInputElement>(EN.ranking.filters.search).value).toBe('');
    const rows = within(data().getByRole('table', { name: DATA.autoBackups })).getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getAllByRole('cell').slice(0, 2).map((cell) => cell.textContent?.trim()))).toEqual([
      [formatDateTime(NOW), '6'],
    ]);
    expect((await deps.backups.read(auto)).games).toHaveLength(6);
  });

  it('refuses an invalid file with the reason, and changes nothing', async () => {
    const { files, deps, logger } = await renderPages([SettingsPage, ListsPage], collection(), ready);
    deps.backupFile.putInvalid('C:/broken.json', 'The file is not valid JSON: Unexpected end of JSON input');
    files.willOpen('C:/broken.json');
    await fireEvent.click(data().getByRole('button', { name: DATA.import }));
    await fireEvent.click(screen.getByRole('button', { name: DATA.importConfirm.confirm }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(DATA.importRefused.message);
    expect(alert.textContent).toContain(DATA.importRefused.action);
    expect(alert.textContent).toContain('The file is not valid JSON: Unexpected end of JSON input');
    expect(deps.games.all()).toHaveLength(6);
    expect(deps.backups.names()).toEqual([]);
    expect(screen.getByRole('button', { name: EN.lists.open('Game 1') })).toBeTruthy();
    expect(await data().findByText(DATA.noAutoBackup)).toBeTruthy();
    expect(logger.entries.map((entry) => entry.level)).toEqual(['info']);
  });

  it('lists the automatic backups with their date, number of games and size, an unreadable one with its problem', async () => {
    const started = startTestApplication(collection());
    const { deps } = started;
    await deps.backups.write('auto_2026-01-01T10-00-00.json', await deps.snapshots.readAll());
    deps.backups.putInvalid('auto_2025-12-31T10-00-00.json', 'data.games: Required');
    await renderStarted([SettingsPage], started, () => screen.getByRole('table', { name: DATA.autoBackups }));
    const table = screen.getByRole('table', { name: DATA.autoBackups });
    const rows = within(table).getAllByRole('row').slice(1);
    const cells = rows.map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent?.trim()));
    expect(cells[0]?.slice(1)).toEqual(['6', expect.stringMatching(/^\d+(\.\d)? (B|KB)$/), DATA.restore]);
    expect(cells[1]?.slice(1)).toEqual([DATA.unreadable('data.games: Required'), '1 B', DATA.restore]);
    const restore = within(rows[1]!).getByRole<HTMLButtonElement>('button');
    expect(restore.disabled).toBe(true);
  });

  it('restores an automatic backup after a confirmation, saving the current library first', async () => {
    const started = startTestApplication(collection());
    const { deps } = started;
    const older = { ...(await deps.snapshots.readAll()), games: [storedGame(42, { title: 'From before', manualRank: rank(1) })] };
    await deps.backups.write('auto_2026-01-01T10-00-00.json', older);
    await renderStarted([SettingsPage, ListsPage], started, () => screen.getByRole('table', { name: DATA.autoBackups }));
    const date = formatDateTime(NOW);
    await fireEvent.click(screen.getByRole('button', { name: DATA.restoreAction(date) }));
    const confirm = screen.getByRole('dialog', { name: DATA.restoreConfirm.title });
    expect(confirm.textContent).toContain(DATA.restoreConfirm.message(date));
    await fireEvent.click(within(confirm).getByRole('button', { name: DATA.restoreConfirm.confirm }));
    await waitFor(() => expect(screen.getByText(DATA.replaced(autoBackupName(NOW)))).toBeTruthy());
    expect(deps.games.all().map((game) => game.title)).toEqual(['From before']);
    await waitFor(() => expect(screen.getByRole('button', { name: EN.lists.open('From before') })).toBeTruthy());
    expect(deps.backups.names()).toEqual(['auto_2026-01-01T10-00-00.json', autoBackupName(NOW)]);
    expect(within(screen.getByRole('table', { name: DATA.autoBackups })).getAllByRole('row')).toHaveLength(3);
  });

  it('does nothing when the restore is cancelled', async () => {
    const started = startTestApplication(collection());
    const { deps } = started;
    await deps.backups.write('auto_2026-01-01T10-00-00.json', await deps.snapshots.readAll());
    await renderStarted([SettingsPage], started, () => screen.getByRole('table', { name: DATA.autoBackups }));
    await fireEvent.click(screen.getByRole('button', { name: DATA.restoreAction(formatDateTime(NOW)) }));
    await fireEvent.click(screen.getByRole('button', { name: EN.common.cancel }));
    expect(deps.backups.names()).toEqual(['auto_2026-01-01T10-00-00.json']);
  });
});

describe('Settings page: about', () => {
  it('shows the version and the link to RAWG', async () => {
    const { links } = await renderPages([SettingsPage], [], ready);
    const about = section(EN.settings.sections.about);
    expect(about.getByText(EN.settings.about.version(TEST_VERSION))).toBeTruthy();
    expect(about.getByText(EN.settings.about.intro)).toBeTruthy();
    await fireEvent.click(about.getByRole('link', { name: EN.providers.rawg }));
    await waitFor(() => expect(links.opened).toEqual([RAWG_HOME]));
  });
});
