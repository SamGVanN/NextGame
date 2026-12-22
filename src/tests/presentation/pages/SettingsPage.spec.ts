/*
 * Settings page: the access to the APIs with their test, the data (export, import, automatic
 * backups) and the version. The lists of values have their own page (ValuesPage.spec.ts). The
 * real use cases run on the fakes; the Lists and Ranking pages are shown with it to see an import
 * reach them.
 */

import { fireEvent, screen, waitFor, within } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { UpdateError } from '../../../application/errors/UpdateError';
import { autoBackupName } from '../../../application/services/autoBackup.service';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { formatDateTime } from '../../../presentation/format/backup';
import { EN } from '../../../presentation/i18n/en';
import { RAWG_API_KEY_PAGE, RAWG_HOME, RELEASES_PAGE, TWITCH_CONSOLE, releaseNotesUrl } from '../../../presentation/links';
import ListsPage from '../../../presentation/pages/ListsPage.svelte';
import RankingPage from '../../../presentation/pages/RankingPage.svelte';
import SettingsPage from '../../../presentation/pages/SettingsPage.svelte';
import { rank } from '../../domain/gameFactory';
import { NOW, collection, storedGame } from '../../application/testDependencies';
import { TEST_DATA_FOLDER, TEST_VERSION, startTestApplication } from '../startedApp';
import { renderPages, renderStarted } from './pageTest';

const API = EN.settings.api;
const DATA = EN.settings.data;

/** The page is drawn: the About section shows the version */
const ready = () => screen.getByText(EN.settings.about.version(TEST_VERSION));

/** The section of the page with this heading */
function section(name: string) {
  return within(screen.getByRole('region', { name }));
}

/** The card of a game in the Lists page */
function card(title: string): HTMLElement {
  return screen.getAllByRole('button', { name: EN.lists.open(title) })[0]!;
}

describe('Settings page', () => {
  it('no longer holds the lists of values: they have their own page', async () => {
    await renderPages([SettingsPage], [], ready);
    expect(screen.queryByRole('list', { name: EN.values.names.platforms })).toBeNull();
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      EN.settings.sections.api,
      EN.settings.sections.data,
      EN.settings.sections.about,
    ]);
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

describe('Settings page: updates', () => {
  const UPDATES = EN.settings.updates;
  const about = () => section(EN.settings.sections.about);

  it('does not look for updates at each start until the user ticks the box, then saves the choice', async () => {
    const { deps } = await renderPages([SettingsPage], [], ready);
    const box = about().getByLabelText<HTMLInputElement>(UPDATES.checkAtStartup);
    await waitFor(() => expect(box.disabled).toBe(false));
    expect(box.checked).toBe(false);
    await fireEvent.click(box);
    await waitFor(() => expect(deps.updatePreferences.current()).toEqual({ checkAtStartup: true }));
    expect(box.checked).toBe(true);
  });

  it('shows the saved choice', async () => {
    const started = startTestApplication();
    await started.deps.updatePreferences.save({ checkAtStartup: true });
    await renderStarted([SettingsPage], started, ready);
    await waitFor(() => expect(about().getByLabelText<HTMLInputElement>(UPDATES.checkAtStartup).checked).toBe(true));
  });

  it('says NextGame is up to date', async () => {
    await renderPages([SettingsPage], [], ready);
    await fireEvent.click(about().getByRole('button', { name: UPDATES.check }));
    await waitFor(() => expect(about().getByText(UPDATES.upToDate(TEST_VERSION))).toBeTruthy());
    expect(about().queryByRole('button', { name: UPDATES.install })).toBeNull();
  });

  it('shows the search while it runs, the button disabled', async () => {
    const started = startTestApplication();
    let finish = () => {};
    started.deps.updater.hold = new Promise((resolve) => (finish = resolve));
    await renderStarted([SettingsPage], started, ready);
    await fireEvent.click(about().getByRole('button', { name: UPDATES.check }));
    expect(about().getByRole<HTMLButtonElement>('button', { name: UPDATES.checking }).disabled).toBe(true);
    finish();
    await waitFor(() => expect(about().getByText(UPDATES.upToDate(TEST_VERSION))).toBeTruthy());
  });

  it('gives the newer version and what is new in it, and installs it after a confirmation', async () => {
    const started = startTestApplication(collection());
    started.deps.updater.offer('0.4.0');
    await renderStarted([SettingsPage], started, ready);
    await fireEvent.click(about().getByRole('button', { name: UPDATES.check }));
    await waitFor(() => expect(about().getByText(UPDATES.available('0.4.0'))).toBeTruthy());
    await fireEvent.click(about().getByRole('link', { name: UPDATES.whatsNew }));
    expect(started.links.opened).toEqual([releaseNotesUrl('0.4.0')]);

    await fireEvent.click(about().getByRole('button', { name: UPDATES.install }));
    const confirm = screen.getByRole('dialog', { name: UPDATES.installConfirm.title('0.4.0') });
    expect(confirm.textContent).toContain(UPDATES.installConfirm.message('0.4.0'));
    expect(started.deps.updater.events).toEqual(['check']);
    await fireEvent.click(within(confirm).getByRole('button', { name: UPDATES.installConfirm.confirm }));
    await waitFor(() => expect(started.deps.updater.events).toEqual(['check', 'install 0.4.0', 'restart']));
    expect(started.deps.backups.names()).toEqual([autoBackupName(NOW)]);
    expect(about().getByText(UPDATES.installing('0.4.0'))).toBeTruthy();
    expect(about().getByRole<HTMLButtonElement>('button', { name: UPDATES.check }).disabled).toBe(true);
  });

  it.each([
    ['in percent', { downloaded: 25, total: 100 }, UPDATES.downloading('0.4.0', 25)],
    ['without percent when its size is unknown', { downloaded: 25, total: null }, UPDATES.downloading('0.4.0', null)],
    ['then the installation', { downloaded: 100, total: 100 }, UPDATES.installing('0.4.0')],
  ])('shows the download %s', async (_name, progress, shown) => {
    const started = startTestApplication();
    started.deps.updater.offer('0.4.0');
    started.deps.updater.progress = [progress];
    let finish = () => {};
    started.deps.updater.installHold = new Promise((resolve) => (finish = resolve));
    await renderStarted([SettingsPage], started, ready);
    await fireEvent.click(about().getByRole('button', { name: UPDATES.check }));
    await fireEvent.click(await about().findByRole('button', { name: UPDATES.install }));
    await fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: UPDATES.installConfirm.confirm }));
    await waitFor(() => expect(about().getByText(shown)).toBeTruthy());
    finish();
  });

  it('says why the search failed, what to do, and links to the releases page', async () => {
    const started = startTestApplication();
    started.deps.updater.failCheck(new UpdateError('check', false, 'error sending request'));
    await renderStarted([SettingsPage], started, ready);
    await fireEvent.click(about().getByRole('button', { name: UPDATES.check }));
    await waitFor(() => expect(about().getByText(EN.errors.update.check.message)).toBeTruthy());
    expect(about().getByText(EN.errors.update.check.action)).toBeTruthy();
    expect(about().getByText('error sending request')).toBeTruthy();
    await fireEvent.click(about().getByRole('link', { name: UPDATES.releasesPage }));
    expect(started.links.opened).toEqual([RELEASES_PAGE]);
    expect(started.logger.entries.map((entry) => entry.level)).toEqual(['info']);
  });

  it('lets a version whose installation failed be installed again', async () => {
    const started = startTestApplication();
    started.deps.updater.offer('0.4.0');
    started.deps.updater.failInstall(new UpdateError('install', true, 'InvalidSignature'));
    await renderStarted([SettingsPage], started, ready);
    await fireEvent.click(about().getByRole('button', { name: UPDATES.check }));
    await fireEvent.click(await about().findByRole('button', { name: UPDATES.install }));
    await fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: UPDATES.installConfirm.confirm }));
    await waitFor(() => expect(about().getByText(EN.errors.update.refused.message)).toBeTruthy());
    expect(about().getByRole('button', { name: UPDATES.install })).toBeTruthy();
    expect(started.deps.updater.events).toEqual(['check', 'install 0.4.0']);
  });
});
