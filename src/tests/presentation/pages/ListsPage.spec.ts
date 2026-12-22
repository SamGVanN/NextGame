/*
 * Lists page: both lists in their order, drag and drop inside a list, the finished games apart,
 * the addition of a game, searched on RAWG or entered by hand, and the filling of missing metadata
 * with its queue of choices and its report. On the real use cases over
 * the in-memory storage.
 */

import { fireEvent, screen, waitFor, within } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { EN } from '../../../presentation/i18n/en';
import ListsPage from '../../../presentation/pages/ListsPage.svelte';
import { PLATFORM_PC, SOURCE_STEAM } from '../../domain/gameFactory';
import { PLATFORM_ARCHIVED, collection, rankedIds, storedGame, testId } from '../../application/testDependencies';
import { candidate, cardTitles, dragInList, renderPages, restartOn } from './pageTest';

const OWNED = EN.gameLists.owned;
const WISHLIST = EN.gameLists.wishlist;

/** The lists are shown once the library is read */
const ready = () => screen.getByRole('list', { name: OWNED });

describe('Lists page', () => {
  it('shows both lists in their order, with the rank, platform and status of each game', async () => {
    await renderPages([ListsPage], collection(), ready);
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']);
    expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12']);
    const card = screen.getByRole('button', { name: EN.lists.open('Game 2') });
    expect(within(card).getByTestId('rank').textContent).toBe('2');
    expect(card.textContent).toContain('PC');
    expect(card.textContent).toContain(EN.playStatus.todo);
  });

  it('keeps the finished and abandoned games apart, without rank', async () => {
    await renderPages([ListsPage], collection(), ready);
    const finished = screen.getByText(EN.lists.finished(1));
    const card = within(finished.closest('details') as HTMLElement).getByRole('button', { name: EN.lists.open('Game 20') });
    expect(within(card).queryByTestId('rank')).toBeNull();
    expect(cardTitles(OWNED)).not.toContain('Game 20');
  });

  it('moves a game by drag and drop: the ranks change at once and are stored', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    dragInList(OWNED, 2, 0);
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 3', 'Game 1', 'Game 2']));
    const ranks = screen.getAllByTestId('rank').slice(0, 3).map((rank) => rank.textContent);
    expect(ranks).toEqual(['1', '2', '3']);
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(3), testId(1), testId(2)]);
    // The other list does not move
    expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12']);
  });

  it('keeps the order after a restart', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    dragInList(WISHLIST, 0, 1);
    await waitFor(() => expect(cardTitles(WISHLIST)).toEqual(['Game 12', 'Game 11']));
    document.body.innerHTML = '';
    await restartOn([ListsPage], deps, ready);
    expect(cardTitles(WISHLIST)).toEqual(['Game 12', 'Game 11']);
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']);
  });

  it('shows a failed move and keeps the stored order', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    deps.games.failNext('saveAll');
    dragInList(OWNED, 0, 2);
    expect((await screen.findByRole('alert')).textContent).toContain('Simulated saveAll failure');
    // The card showed at its new place at once, then comes back once the lists are read again
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']));
  });

  it('shows the label of an archived platform on the games that use it', async () => {
    await renderPages([ListsPage], [storedGame(1, { platformId: PLATFORM_ARCHIVED })], ready);
    expect(screen.getByRole('button', { name: EN.lists.open('Game 1') }).textContent).toContain('Dreamcast');
  });

  it('says when a list is empty', async () => {
    await renderPages([ListsPage], [storedGame(1)], ready);
    expect(screen.getByText(EN.lists.empty)).toBeTruthy();
  });

  it('opens the sheet of a game on a click', async () => {
    await renderPages([ListsPage], collection(), ready);
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.open('Game 2') }));
    expect(screen.getByRole('dialog', { name: 'Game 2' })).toBeTruthy();
  });

  it('links to the page of the platforms, sources and genres', async () => {
    await renderPages([ListsPage], collection(), ready);
    expect(screen.getByRole('link', { name: EN.lists.manageValues }).getAttribute('href')).toBe('/lists/values');
  });
});

describe('"Got it" on the wish list', () => {
  const gotIt = (title: string) => screen.getByRole('button', { name: EN.lists.gotItAction(title) });

  /** Opens the menu of « Got it » on a card and picks an entry */
  async function gotItWith(title: string, entry: string): Promise<void> {
    await fireEvent.click(gotIt(title));
    const menu = screen.getByRole('menu', { name: EN.lists.gotItMenu(title) });
    await fireEvent.click(within(menu).getByRole('menuitem', { name: entry }));
  }

  it('is offered on every wish-list card, and on no owned one', async () => {
    await renderPages([ListsPage], collection(), ready);
    const owned = screen.getByRole('list', { name: OWNED });
    expect(within(owned).queryAllByRole('button', { name: /^Move / })).toEqual([]);
    const wishlist = screen.getByRole('list', { name: WISHLIST });
    expect(within(wishlist).getAllByRole('button', { name: /^Move / }).map((button) => button.textContent?.trim())).toEqual([
      EN.lists.gotIt,
      EN.lists.gotIt,
    ]);
  });

  it('opens a menu of the active sources, then « No source yet », and moves nothing yet', async () => {
    await renderPages([ListsPage], collection(), ready);
    await fireEvent.click(gotIt('Game 12'));
    expect(gotIt('Game 12').getAttribute('aria-expanded')).toBe('true');
    const menu = screen.getByRole('menu', { name: EN.lists.gotItMenu('Game 12') });
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual([
      'Steam',
      EN.lists.noSourceYet,
    ]);
    expect(document.activeElement).toBe(within(menu).getByRole('menuitem', { name: 'Steam' }));
    expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12']);
  });

  it('closes the menu with Escape or a click elsewhere, and moves nothing', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const before = deps.games.all();
    await fireEvent.click(gotIt('Game 12'));
    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(gotIt('Game 12'));
    await fireEvent.click(gotIt('Game 12'));
    await fireEvent.click(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(deps.games.all()).toEqual(before);
  });

  it('moves the game to the top of Owned with the source chosen in the menu', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    await gotItWith('Game 12', 'Steam');
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 12', 'Game 1', 'Game 2', 'Game 3']));
    expect(deps.games.all().find((game) => game.id === testId(12))).toMatchObject({ owned: true, sourceId: SOURCE_STEAM });
    expect(screen.getByText(EN.lists.movedToOwnedFrom('Game 12', 'Steam'))).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('moves the game to the top of Owned at once, without opening its sheet, and says to set its source', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    await gotItWith('Game 12', EN.lists.noSourceYet);
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 12', 'Game 1', 'Game 2', 'Game 3']));
    expect(cardTitles(WISHLIST)).toEqual(['Game 11']);
    expect(screen.getAllByTestId('rank').slice(0, 4).map((rank) => rank.textContent)).toEqual(['1', '2', '3', '4']);
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(12), testId(1), testId(2), testId(3)]);
    expect(screen.getByText(EN.lists.movedToOwned('Game 12'))).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('moves a finished wish-list game to Owned without a rank', async () => {
    const games = [...collection(), storedGame(21, { title: 'Done', owned: false, status: 'finished', manualRank: null })];
    const { deps } = await renderPages([ListsPage], games, ready);
    await gotItWith('Done', EN.lists.noSourceYet);
    await waitFor(() => expect(screen.getByText(EN.lists.movedToOwnedUnranked('Done'))).toBeTruthy());
    expect(deps.games.all().find((game) => game.id === testId(21))).toMatchObject({ owned: true, manualRank: null });
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']);
    expect(screen.getByText(EN.lists.finished(2))).toBeTruthy();
  });

  it('names the source chosen for a finished game, which gets no rank', async () => {
    const games = [...collection(), storedGame(21, { title: 'Done', owned: false, status: 'finished', manualRank: null })];
    const { deps } = await renderPages([ListsPage], games, ready);
    await gotItWith('Done', 'Steam');
    await waitFor(() => expect(screen.getByText(EN.lists.movedToOwnedUnrankedFrom('Done', 'Steam'))).toBeTruthy());
    expect(deps.games.all().find((game) => game.id === testId(21))).toMatchObject({ manualRank: null, sourceId: SOURCE_STEAM });
  });

  it('shows a failure, says nothing moved, and keeps both lists', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    deps.games.failNext('saveAll');
    await gotItWith('Game 11', EN.lists.noSourceYet);
    expect((await screen.findByRole('alert')).textContent).toContain('Simulated saveAll failure');
    expect(screen.queryByText(EN.lists.movedToOwned('Game 11'))).toBeNull();
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']);
    expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12']);
  });
});

describe('Adding a game', () => {
  async function startAdding(title: string) {
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.addGame }));
    await fireEvent.input(screen.getByRole('textbox', { name: /Title/ }), { target: { value: title } });
  }

  async function pickPlatformAndSave() {
    const sheet = screen.getByRole('dialog', { name: EN.gameSheet.addTitle });
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.platform), { target: { value: PLATFORM_PC } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
  }

  it('takes the only result with exactly the typed title, without asking, and fills the sheet', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    deps.rawg.willAnswer([candidate(9767, 'Hollow Knight'), candidate(1, 'Hollow Knight: Silksong')]);
    await startAdding('hollow knight');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.search }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    expect(within(sheet).getByRole<HTMLInputElement>('textbox', { name: /Title/ }).value).toBe('Hollow Knight');
    expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.metascore).value).toBe('87');
    expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.rawgId).value).toBe('9767');
    await pickPlatformAndSave();
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3', 'Hollow Knight']));
    expect(deps.games.all().find((game) => game.title === 'Hollow Knight')).toMatchObject({
      rawgId: 9767,
      metascore: 87,
      bannerUrl: 'https://media.rawg.io/9767.jpg',
      releaseDate: '2017-02-24',
    });
    expect(screen.getByText(EN.gameSheet.added('Hollow Knight'))).toBeTruthy();
  });

  it('lets the user choose when the title does not designate one game, and applies nothing before', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    deps.rawg.willAnswer([candidate(1, 'DOOM', { releaseDate: '1993-12-10' }), candidate(2, 'DOOM', { releaseDate: '2016-05-13' })]);
    await startAdding('Doom');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.search }));
    const picker = await screen.findByRole('dialog', { name: EN.metadata.pickerTitle('RAWG') });
    expect(within(picker).getByText(/1993-12-10/)).toBeTruthy();
    // RAWG gives a banner only: the choice shows it in place of the cover
    const images = within(picker).getAllByRole('img', { name: EN.lists.coverAlt('DOOM') });
    expect(images.map((image) => image.getAttribute('src'))).toEqual(['https://media.rawg.io/1.jpg', 'https://media.rawg.io/2.jpg']);
    // Nothing used yet: the first step is still there, no sheet
    expect(screen.queryByRole('dialog', { name: EN.lists.addGame })).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: EN.gameSheet.addTitle })).toBeNull();
    const choices = within(picker).getAllByRole('button', { name: `${EN.metadata.choose} DOOM` });
    await fireEvent.click(choices[1]!);
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    await waitFor(() => expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.rawgId).value).toBe('2'));
    expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.releaseDate).value).toBe('2016-05-13');
  });

  it('closes the choice without using any result', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    deps.rawg.willAnswer([candidate(1, 'DOOM'), candidate(2, 'DOOM')]);
    await startAdding('Doom');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.search }));
    const picker = await screen.findByRole('dialog', { name: EN.metadata.pickerTitle('RAWG') });
    await fireEvent.click(within(picker).getByRole('button', { name: EN.common.cancel }));
    expect(screen.queryByRole('dialog', { name: EN.metadata.pickerTitle('RAWG') })).toBeNull();
    expect(deps.games.all()).toHaveLength(6);
  });

  it('says when RAWG knows no such game', async () => {
    await renderPages([ListsPage], collection(), ready);
    await startAdding('qxzvqxzv');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.search }));
    expect(await screen.findByText(EN.metadata.noResult('RAWG', 'qxzvqxzv'))).toBeTruthy();
  });

  it('shows a failed search with what to do', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const { ProviderError } = await import('../../../application/errors/ProviderError');
    deps.rawg.failNext(new ProviderError('rawg', 'not_configured', 'No RAWG API key'));
    await startAdding('Hades');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.search }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(EN.errors.provider.not_configured('RAWG').action);
  });

  it('adds a game entered by hand, to the end of its list', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    await startAdding('Outer Wilds');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.byHand }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.list), { target: { value: 'wishlist' } });
    await pickPlatformAndSave();
    await waitFor(() => expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12', 'Outer Wilds']));
    expect(deps.rawg.searches).toEqual([]);
  });

  it('adds a game without platform, and its card says so', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    await startAdding('Outer Wilds');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.byHand }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    // Owned at first: both the platform and the source are still to fill in
    expect(within(sheet).getAllByText(EN.common.notSetYet)).toHaveLength(2);
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.list), { target: { value: 'wishlist' } });
    expect(within(sheet).getAllByText(EN.common.notSetYet)).toHaveLength(1);
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12', 'Outer Wilds']));
    expect(deps.games.all().find((game) => game.title === 'Outer Wilds')).toMatchObject({ platformId: null });
    const card = screen.getByRole('button', { name: EN.lists.open('Outer Wilds') });
    expect(card.textContent).toContain(EN.lists.missing.platform);
    expect(card.textContent).not.toContain(EN.lists.missing.source);
  });

  it('needs a title to save', async () => {
    await renderPages([ListsPage], collection(), ready);
    await startAdding('Outer Wilds');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.byHand }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    await fireEvent.input(within(sheet).getByRole('textbox', { name: /Title/ }), { target: { value: '  ' } });
    expect(within(sheet).getByRole<HTMLButtonElement>('button', { name: EN.common.save }).disabled).toBe(true);
    expect(within(sheet).getByText(EN.gameSheet.required)).toBeTruthy();
  });

  it('marks an owned game without source, and nothing on a complete card', async () => {
    await renderPages([ListsPage], collection(), ready);
    expect(screen.getByRole('button', { name: EN.lists.open('Game 1') }).textContent).not.toContain(EN.lists.missing.source);
    expect(screen.getByRole('button', { name: EN.lists.open('Game 2') }).textContent).toContain(EN.lists.missing.source);
    expect(screen.getByRole('button', { name: EN.lists.open('Game 11') }).textContent).not.toContain(EN.lists.missing.source);
  });

  it('needs a title before searching or going on', async () => {
    await renderPages([ListsPage], collection(), ready);
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.addGame }));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: EN.addGame.search }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: EN.addGame.byHand }).disabled).toBe(true);
  });
});

describe('Fill missing metadata', () => {
  const fillButton = () => screen.getByRole('button', { name: EN.fill.button });

  /** Opens the menu of the filling and picks an API */
  async function fillFrom(provider: 'RAWG' | 'IGDB'): Promise<void> {
    await fireEvent.click(fillButton());
    const menu = screen.getByRole('menu', { name: EN.fill.menu });
    await fireEvent.click(within(menu).getByRole('menuitem', { name: EN.fill.fromProvider(provider) }));
  }

  const games = () => [
    storedGame(1, { title: 'Hollow Knight' }),
    storedGame(2, { title: 'DOOM' }),
    storedGame(3, { title: 'Prey', owned: false }),
  ];

  it('offers RAWG and IGDB, and searches only the API chosen', async () => {
    const { deps } = await renderPages([ListsPage], [storedGame(1, { title: 'Hollow Knight' })], ready);
    await fireEvent.click(fillButton());
    const menu = screen.getByRole('menu', { name: EN.fill.menu });
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual([
      EN.fill.fromProvider('RAWG'),
      EN.fill.fromProvider('IGDB'),
    ]);
    await fireEvent.click(within(menu).getByRole('menuitem', { name: EN.fill.fromProvider('IGDB') }));
    await screen.findByRole('dialog', { name: EN.fill.reportTitle('IGDB') });
    expect(deps.igdb.searches).toEqual(['Hollow Knight']);
    expect(deps.rawg.searches).toEqual([]);
  });

  it('shows the progress and Stop while it searches, then the button again', async () => {
    const { deps } = await renderPages([ListsPage], [storedGame(1, { title: 'Hollow Knight' })], ready);
    let release: () => void = () => {};
    const search = deps.rawg.search.bind(deps.rawg);
    deps.rawg.search = async (title) => {
      await new Promise<void>((resolve) => (release = resolve));
      return search(title);
    };
    await fillFrom('RAWG');
    await waitFor(() => expect(screen.getByRole('status').textContent?.trim()).toBe(EN.fill.progress('RAWG', 0, 1)));
    await fireEvent.click(screen.getByRole('button', { name: EN.fill.stop }));
    expect(screen.getByRole('button', { name: EN.fill.stopping })).toHaveProperty('disabled', true);
    release();
    await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    expect(fillButton()).toBeTruthy();
  });

  it('asks for each game with several results, by click or by key, then reports what is left', async () => {
    const { deps } = await renderPages([ListsPage], games(), ready);
    deps.rawg.willAnswerFor('Hollow Knight', [candidate(9767, 'Hollow Knight')]);
    deps.rawg.willAnswerFor('DOOM', [candidate(1, 'DOOM', { releaseDate: '1993-12-10' }), candidate(2, 'DOOM')]);
    deps.rawg.willAnswerFor('Prey', [candidate(3, 'Prey'), candidate(4, 'Prey')]);
    await fillFrom('RAWG');

    const queue = await screen.findByRole('dialog', { name: EN.fill.queueTitle('RAWG', 1, 2) }, { timeout: 3000 });
    expect(queue.textContent).toContain(EN.fill.queueIntro('DOOM'));
    await fireEvent.click(within(queue).getByRole('button', { name: EN.fill.chooseNumber(1, 'DOOM') }));
    await screen.findByRole('dialog', { name: EN.fill.queueTitle('RAWG', 2, 2) });
    await fireEvent.keyDown(window, { key: 's' });

    const report = await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    expect(report.textContent).toContain(EN.fill.completed(2));
    const toDo = within(report).getByRole('region', { name: EN.fill.toDoTitle(1) });
    expect(toDo.textContent).toContain('Prey');
    expect(toDo.textContent).toContain(EN.fill.reasons.skipped);
    expect(deps.games.all().find((game) => game.id === testId(2))).toMatchObject({ rawgId: 1, releaseDate: '1993-12-10' });
    expect(deps.games.all().find((game) => game.id === testId(3))?.rawgId).toBeNull();
  });

  it('chooses with the number keys', async () => {
    const { deps } = await renderPages([ListsPage], [storedGame(2, { title: 'DOOM' })], ready);
    deps.rawg.willAnswer([candidate(1, 'DOOM'), candidate(2, 'DOOM')]);
    await fillFrom('RAWG');
    await screen.findByRole('dialog', { name: EN.fill.queueTitle('RAWG', 1, 1) });
    await fireEvent.keyDown(window, { key: '9' });
    await fireEvent.keyDown(window, { key: '2', ctrlKey: true });
    expect(screen.getByRole('dialog', { name: EN.fill.queueTitle('RAWG', 1, 1) })).toBeTruthy();
    await fireEvent.keyDown(window, { key: '2' });
    await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    expect(deps.games.all()[0]?.rawgId).toBe(2);
  });

  it('leaves the rest of the queue to do when its window is closed', async () => {
    const { deps } = await renderPages([ListsPage], games(), ready);
    deps.rawg.willAnswer([candidate(1, 'Other'), candidate(2, 'Another')]);
    await fillFrom('RAWG');
    const queue = await screen.findByRole('dialog', { name: EN.fill.queueTitle('RAWG', 1, 3) }, { timeout: 3000 });
    await fireEvent.click(within(queue).getByRole('button', { name: EN.common.close }));
    const report = await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    expect(within(report).getByRole('region', { name: EN.fill.toDoTitle(3) }).textContent).toContain(
      EN.fill.reasons.not_reviewed
    );
  });

  it('opens the sheet of a game from the report, and shows the report again when the sheet closes', async () => {
    const { deps } = await renderPages([ListsPage], [storedGame(1, { title: 'Hollow Knight' })], ready);
    deps.rawg.willAnswer([]);
    await fillFrom('RAWG');
    const report = await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    expect(report.textContent).toContain(EN.fill.reasons.no_result('RAWG'));

    await fireEvent.click(within(report).getByRole('button', { name: EN.fill.openGame('Hollow Knight') }));
    const sheet = await screen.findByRole('dialog', { name: 'Hollow Knight' });
    expect(screen.queryByRole('dialog', { name: EN.fill.reportTitle('RAWG') })).toBeNull();
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.cancel }));

    const again = await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    await fireEvent.click(within(again).getAllByRole('button', { name: EN.common.close }).at(-1)!);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: EN.fill.reportTitle('RAWG') })).toBeNull());
  });

  it('reports a known id missing from the results, the failures with what to do, and the games unchanged', async () => {
    const { deps } = await renderPages(
      [ListsPage],
      [
        storedGame(1, { title: 'Known id', rawgId: 99 }),
        storedGame(2, { title: 'Odd answer' }),
        storedGame(3, { title: 'Nothing new', rawgId: 3 }),
        storedGame(4, { title: 'Also nothing new', rawgId: 4 }),
      ],
      ready
    );
    deps.rawg.willAnswerFor('Known id', [candidate(1, 'Known id')]);
    deps.rawg.willAnswerFor('Odd answer', new ProviderError('rawg', 'unexpected_response', 'odd'));
    deps.rawg.willAnswerFor('Nothing new', [candidate(3, 'Nothing new', { bannerUrl: null, metascore: null, releaseDate: null })]);
    deps.rawg.willAnswerFor('Also nothing new', [candidate(4, 'Also nothing new', { bannerUrl: null, metascore: null, releaseDate: null })]);
    await fillFrom('RAWG');
    const report = await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });

    expect(report.textContent).toContain(EN.fill.completed(0));
    expect(report.textContent).toContain(EN.fill.unchanged(2));
    expect(within(report).getByRole('region', { name: EN.fill.toDoTitle(1) }).textContent).toContain(
      EN.fill.reasons.id_not_found('RAWG')
    );
    const failed = within(report).getByRole('region', { name: EN.fill.failedTitle(1) });
    expect(failed.textContent).toContain(EN.errors.provider.unexpected_response('RAWG').message);
    expect(EN.fill.completed(1)).toBe('1 game completed.');
    expect(EN.fill.unchanged(1)).toBe('1 game found with nothing new to add.');
  });

  it('says so when every game already has what the API can fill', async () => {
    await renderPages([ListsPage], [], ready);
    await fillFrom('IGDB');
    await screen.findByText(EN.fill.nothingToFill('IGDB'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
