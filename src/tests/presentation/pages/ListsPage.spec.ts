/*
 * Lists page: both lists in their order, drag and drop inside a list, the finished games apart,
 * the addition of a game, searched on RAWG or entered by hand, and the filling of missing metadata
 * with its queue of choices and its report. On the real use cases over
 * the in-memory storage.
 */

import { fireEvent, screen, waitFor, within } from '@testing-library/svelte';
import Sortable from 'sortablejs';
import { describe, it, expect } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { EN } from '../../../presentation/i18n/en';
import ListsPage from '../../../presentation/pages/ListsPage.svelte';
import { PLATFORM_PC, SOURCE_STEAM, rank } from '../../domain/gameFactory';
import { PLATFORM_ARCHIVED, collection, rankedIds, storedGame, testId } from '../../application/testDependencies';
import { candidate, cardTitles, dragInList, renderPages, restartOn } from './pageTest';

const OWNED = EN.gameLists.owned;
const WISHLIST = EN.gameLists.wishlist;

/** The lists are shown once the library is read */
const ready = () => screen.getByRole('list', { name: OWNED });

/** Opens the "Manage" menu of the page */
async function openMore(): Promise<HTMLElement> {
  await fireEvent.click(screen.getByRole('button', { name: EN.lists.more }));
  return screen.getByRole('menu', { name: EN.lists.more });
}

describe('Lists page', () => {
  it('shows both lists in their order, with the rank, platform and status of each game', async () => {
    await renderPages([ListsPage], collection(), ready);
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']);
    expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12']);
    const card = screen.getByRole('button', { name: EN.lists.open('Game 2') });
    expect(screen.getByRole('button', { name: EN.lists.changeRank('Game 2', 2) }).textContent).toBe('2');
    expect(card.textContent).toContain('PC');
    expect(card.textContent).toContain(EN.playStatus.todo);
  });

  it('keeps the finished and abandoned games apart, without rank nor grip', async () => {
    await renderPages([ListsPage], collection(), ready);
    const finished = screen.getByText(EN.lists.finished(1));
    const details = finished.closest('details') as HTMLElement;
    const card = within(details).getByRole('button', { name: EN.lists.open('Game 20') });
    expect(within(card).queryByTestId('rank')).toBeNull();
    expect(within(details).queryByTestId('grip')).toBeNull();
    expect(within(screen.getByRole('list', { name: OWNED })).getAllByTestId('grip')).toHaveLength(3);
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

  /**
   * Clicks the rank of a game and returns the field that replaces it
   * @param title The game
   * @param rank Its rank now
   */
  async function openRank(title: string, rank: number): Promise<HTMLInputElement> {
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.changeRank(title, rank) }));
    const field = screen.getByRole('spinbutton', { name: new RegExp(`^New rank of ${title},`) });
    return field as HTMLInputElement;
  }

  it('moves a game to the rank typed on its card, as a drag and drop: the others shift by one', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const field = await openRank('Game 3', 3);
    // The field has the focus and the rank selected, so that a number typed replaces it
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe('3');
    expect(field.getAttribute('aria-label')).toBe(EN.lists.newRank('Game 3', 3));
    await fireEvent.input(field, { target: { value: '1' } });
    await fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 3', 'Game 1', 'Game 2']));
    expect(screen.getAllByTestId('rank').slice(0, 3).map((rank) => rank.textContent)).toEqual(['1', '2', '3']);
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(3), testId(1), testId(2)]);
    expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12']);
    // The sheet did not open
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('moves a game down to the rank typed, and keeps the move once the field is left', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const field = await openRank('Game 1', 1);
    await fireEvent.input(field, { target: { value: '2' } });
    await fireEvent.blur(field);
    await waitFor(() => expect(rankedIds(deps.games.all(), true)).toEqual([testId(2), testId(1), testId(3)]));
    expect(cardTitles(OWNED)).toEqual(['Game 2', 'Game 1', 'Game 3']);
  });

  it('puts the game last for a rank past the end of its list, and first for a rank below 1', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    let field = await openRank('Game 1', 1);
    await fireEvent.input(field, { target: { value: '99' } });
    await fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 2', 'Game 3', 'Game 1']));
    field = await openRank('Game 1', 3);
    await fireEvent.input(field, { target: { value: '0' } });
    await fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']));
    expect(rankedIds(deps.games.all(), true)).toEqual([testId(1), testId(2), testId(3)]);
  });

  it('moves nothing on Escape, on an empty field or on the same rank', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const before = deps.games.all();
    let field = await openRank('Game 2', 2);
    await fireEvent.input(field, { target: { value: '1' } });
    await fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByRole('spinbutton')).toBeNull();
    for (const typed of ['', '2']) {
      field = await openRank('Game 2', 2);
      await fireEvent.input(field, { target: { value: typed } });
      await fireEvent.keyDown(field, { key: 'Enter' });
      expect(screen.queryByRole('spinbutton')).toBeNull();
    }
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']);
    expect(deps.games.all()).toEqual(before);
  });

  it('shows a failed move by rank and keeps the stored order', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    deps.games.failNext('saveAll');
    const field = await openRank('Game 1', 1);
    await fireEvent.input(field, { target: { value: '3' } });
    await fireEvent.keyDown(field, { key: 'Enter' });
    expect((await screen.findByRole('alert')).textContent).toContain('Simulated saveAll failure');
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

  it('links to the page of the platforms, sources and genres from the "Manage" menu', async () => {
    await renderPages([ListsPage], collection(), ready);
    expect(screen.queryByRole('link', { name: EN.lists.manageValues })).toBeNull();
    // A gear and a caret around its name, which screen readers do not read
    const button = screen.getByRole('button', { name: EN.lists.more });
    expect(button.textContent?.replace(/\s/g, '')).toBe(`⚙${EN.lists.more}▾`);
    const menu = await openMore();
    const link = within(menu).getByRole('menuitem', { name: EN.lists.manageValues });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/lists/values');
    await fireEvent.click(link);
    expect(screen.queryByRole('menu', { name: EN.lists.more })).toBeNull();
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
    // The wish list by default, at its top
    await waitFor(() => expect(cardTitles(WISHLIST)).toEqual(['Hollow Knight', 'Game 11', 'Game 12']));
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3']);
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

  it('adds a game entered by hand to the wish list by default, at its top', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    await startAdding('Outer Wilds');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.byHand }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    expect(within(sheet).getByLabelText<HTMLSelectElement>(EN.fields.list).value).toBe('wishlist');
    await pickPlatformAndSave();
    await waitFor(() => expect(cardTitles(WISHLIST)).toEqual(['Outer Wilds', 'Game 11', 'Game 12']));
    expect(deps.rawg.searches).toEqual([]);
  });

  it('adds a game to the end of Owned when that list is chosen in the sheet', async () => {
    await renderPages([ListsPage], collection(), ready);
    await startAdding('Outer Wilds');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.byHand }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.list), { target: { value: 'owned' } });
    await pickPlatformAndSave();
    await waitFor(() => expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3', 'Outer Wilds']));
    expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12']);
  });

  it('adds a game without platform, and its card says so', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    await startAdding('Outer Wilds');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.byHand }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    // Wish list at first: only the platform is still to fill in; an owned game also needs its source
    expect(within(sheet).getAllByText(EN.common.notSetYet)).toHaveLength(1);
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.list), { target: { value: 'owned' } });
    expect(within(sheet).getAllByText(EN.common.notSetYet)).toHaveLength(2);
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.list), { target: { value: 'wishlist' } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(cardTitles(WISHLIST)).toEqual(['Outer Wilds', 'Game 11', 'Game 12']));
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
  /** Opens the "Manage" menu and picks an API */
  async function fillFrom(provider: 'RAWG' | 'IGDB'): Promise<void> {
    const menu = await openMore();
    await fireEvent.click(within(menu).getByRole('menuitem', { name: EN.fill.fromProvider(provider) }));
  }

  const games = () => [
    storedGame(1, { title: 'Hollow Knight' }),
    storedGame(2, { title: 'DOOM' }),
    storedGame(3, { title: 'Prey', owned: false }),
  ];

  it('offers RAWG and IGDB, and searches only the API chosen', async () => {
    const { deps } = await renderPages([ListsPage], [storedGame(1, { title: 'Hollow Knight' })], ready);
    const menu = await openMore();
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual([
      EN.fill.fromProvider('RAWG'),
      EN.fill.fromProvider('IGDB'),
      EN.lists.manageValues,
    ]);
    await fireEvent.click(within(menu).getByRole('menuitem', { name: EN.fill.fromProvider('IGDB') }));
    await screen.findByRole('dialog', { name: EN.fill.reportTitle('IGDB') });
    expect(deps.igdb.searches).toEqual(['Hollow Knight']);
    expect(deps.rawg.searches).toEqual([]);
  });

  it('shows the progress and Stop in a banner while it searches, the fill greyed out in the menu', async () => {
    const { deps } = await renderPages([ListsPage], [storedGame(1, { title: 'Hollow Knight' })], ready);
    let release: () => void = () => {};
    const search = deps.rawg.search.bind(deps.rawg);
    deps.rawg.search = async (title) => {
      await new Promise<void>((resolve) => (release = resolve));
      return search(title);
    };
    await fillFrom('RAWG');
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain(EN.fill.progress('RAWG', 0, 1)));
    const menu = await openMore();
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.hasAttribute('disabled'))).toEqual([true, true, false]);
    // The arrow keys and the first focus skip the greyed-out choices
    expect(document.activeElement).toBe(items[2]);
    await fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[2]);
    await fireEvent.keyDown(menu, { key: 'Escape' });
    await fireEvent.click(within(screen.getByRole('status')).getByRole('button', { name: EN.fill.stop }));
    expect(screen.getByRole('button', { name: EN.fill.stopping })).toHaveProperty('disabled', true);
    release();
    await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    expect(screen.queryByRole('status')).toBeNull();
    const after = await openMore();
    expect(within(after).getAllByRole('menuitem').map((item) => item.hasAttribute('disabled'))).toEqual([false, false, false]);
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

  it('works while a search is typed, and the filtered lists show what was filled', async () => {
    const { deps } = await renderPages(
      [ListsPage],
      [storedGame(1, { title: 'Hollow Knight', manualRank: rank(1) }), storedGame(2, { title: 'Hades', manualRank: rank(2) })],
      ready
    );
    deps.rawg.willAnswerFor('Hollow Knight', [candidate(9767, 'Hollow Knight')]);
    deps.rawg.willAnswerFor('Hades', [candidate(3498, 'Hades')]);
    await fireEvent.input(screen.getByRole('searchbox', { name: EN.lists.search }), { target: { value: 'hollow' } });
    expect(cardTitles(OWNED)).toEqual(['Hollow Knight']);
    const cover = () => within(screen.getByRole('button', { name: EN.lists.open('Hollow Knight') })).getByRole('img');
    expect(cover().getAttribute('src')).toBeNull();

    await fillFrom('RAWG');
    const report = await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    // Every game is filled, not only the ones the search shows
    expect(report.textContent).toContain(EN.fill.completed(2));
    await fireEvent.click(within(report).getAllByRole('button', { name: EN.common.close }).at(-1)!);

    expect(screen.getByRole<HTMLInputElement>('searchbox', { name: EN.lists.search }).value).toBe('hollow');
    expect(cardTitles(OWNED)).toEqual(['Hollow Knight']);
    await waitFor(() => expect(cover().getAttribute('src')).toBe('https://media.rawg.io/9767.jpg'));
  });

  it('greys out a result that is another game of the library, and reports the games it leaves to do', async () => {
    const complete = { bannerUrl: 'b.jpg', releaseDate: '2006-07-11', metascore: createMetascore(80) };
    const { deps } = await renderPages(
      [ListsPage],
      [
        storedGame(1, { title: 'Prey' }),
        storedGame(2, { title: 'Prey 2006', rawgId: 2006, ...complete }),
        storedGame(3, { title: 'Prey 2006 again' }),
        storedGame(4, { title: 'Quake' }),
        storedGame(5, { title: 'Quake 1996', rawgId: 1996, ...complete }),
      ],
      ready
    );
    deps.rawg.willAnswerFor('Prey', [candidate(2006, 'Prey'), candidate(2017, 'Prey')]);
    deps.rawg.willAnswerFor('Prey 2006 again', [candidate(2006, 'Prey 2006 again')]);
    deps.rawg.willAnswerFor('Quake', [candidate(1996, 'Quake'), candidate(1996, 'QUAKE')]);
    await fillFrom('RAWG');

    const queue = await screen.findByRole('dialog', { name: EN.fill.queueTitle('RAWG', 1, 1) }, { timeout: 3000 });
    expect(queue.textContent).toContain(EN.fill.takenBy('Prey 2006'));
    expect(within(queue).getByRole('button', { name: EN.fill.chooseNumber(1, 'Prey') })).toHaveProperty('disabled', true);
    await fireEvent.keyDown(window, { key: '1' });
    expect(screen.getByRole('dialog', { name: EN.fill.queueTitle('RAWG', 1, 1) })).toBeTruthy();
    await fireEvent.click(within(queue).getByRole('button', { name: EN.fill.chooseNumber(2, 'Prey') }));

    const report = await screen.findByRole('dialog', { name: EN.fill.reportTitle('RAWG') }, { timeout: 3000 });
    expect(report.textContent).toContain(EN.fill.completed(1));
    const toDo = within(report).getByRole('region', { name: EN.fill.toDoTitle(2) });
    expect(toDo.textContent).toContain(EN.fill.reasons.in_library('RAWG', 'Prey 2006'));
    expect(toDo.textContent).toContain(EN.fill.reasons.all_in_library('RAWG'));
    expect(within(report).queryByRole('region', { name: EN.fill.failedTitle(1) })).toBeNull();
    expect(deps.games.all().find((game) => game.id === testId(1))?.rawgId).toBe(2017);
    expect(deps.games.all().filter((game) => game.rawgId === 2006)).toHaveLength(1);
  });

  it('says so when every game already has what the API can fill', async () => {
    await renderPages([ListsPage], [], ready);
    await fillFrom('IGDB');
    await screen.findByText(EN.fill.nothingToFill('IGDB'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Search in the lists', () => {
  const searchBox = () => screen.getByRole('searchbox', { name: EN.lists.search });
  /** The banner of the search */
  const banner = () => screen.queryByRole('status');
  const typeSearch = (text: string) => fireEvent.input(searchBox(), { target: { value: text } });
  const games = () => [
    ...collection(),
    storedGame(4, { title: 'Hadès', manualRank: rank(4) }),
    storedGame(13, { title: 'Hades II', owned: false, sourceId: null, manualRank: rank(3) }),
  ];

  it('keeps the games of both lists whose title contains the search, case and accents ignored', async () => {
    await renderPages([ListsPage], games(), ready);
    await typeSearch('HADES');
    expect(cardTitles(OWNED)).toEqual(['Hadès']);
    expect(cardTitles(WISHLIST)).toEqual(['Hades II']);
    // The ranks stay the ones of the whole list
    expect(screen.getAllByTestId('rank').map((rank) => rank.textContent)).toEqual(['4', '3']);
  });

  it('shows the finished games found, unfolded', async () => {
    await renderPages([ListsPage], games(), ready);
    await typeSearch('game 20');
    expect(cardTitles(OWNED)).toEqual([]);
    const finished = screen.getByText(EN.lists.finished(1)).closest('details') as HTMLDetailsElement;
    expect(finished.open).toBe(true);
    expect(within(finished).getByRole('button', { name: EN.lists.open('Game 20') })).toBeTruthy();
  });

  it('says when a list has no game matching', async () => {
    await renderPages([ListsPage], games(), ready);
    await typeSearch('Game 1');
    expect(cardTitles(OWNED)).toEqual(['Game 1']);
    expect(cardTitles(WISHLIST)).toEqual(['Game 11', 'Game 12']);
    await typeSearch('zelda');
    expect(screen.getAllByText(EN.lists.noMatch)).toHaveLength(2);
    expect(screen.queryByText(EN.lists.empty)).toBeNull();
  });

  it('turns the drag and drop off while a search is typed, says so, and back on once it is cleared', async () => {
    const { deps } = await renderPages([ListsPage], games(), ready);
    expect(screen.getByText(EN.pages.lists.intro)).toBeTruthy();
    await typeSearch('game');
    expect(banner()?.textContent).toContain(EN.lists.searchDragOff);
    expect(screen.queryAllByTestId('grip')).toEqual([]);
    // The ranks show, but cannot be typed
    expect(screen.getAllByTestId('rank').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /: type a new rank$/ })).toBeNull();
    expect(Sortable.get(screen.getByRole('list', { name: OWNED }))).toBeFalsy();
    expect(Sortable.get(screen.getByRole('list', { name: WISHLIST }))).toBeFalsy();
    await typeSearch('');
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3', 'Hadès']);
    expect(banner()).toBeNull();
    expect(within(screen.getByRole('list', { name: OWNED })).getAllByTestId('grip')).toHaveLength(4);
    expect(screen.getByRole('button', { name: EN.lists.changeRank('Hadès', 4) })).toBeTruthy();
    dragInList(OWNED, 2, 0);
    await waitFor(() => expect(rankedIds(deps.games.all(), true)).toEqual([testId(3), testId(1), testId(2), testId(4)]));
  });

  it('counts the games found in both lists, finished ones included', async () => {
    await renderPages([ListsPage], games(), ready);
    await typeSearch('HADES');
    expect(banner()?.textContent).toContain(EN.lists.matches(2, 'HADES'));
    await typeSearch('  game 20 ');
    expect(banner()?.textContent).toContain(EN.lists.matches(1, 'game 20'));
  });

  it('clears the search from the banner, or with Escape', async () => {
    await renderPages([ListsPage], games(), ready);
    await typeSearch('hades');
    await fireEvent.click(within(banner()!).getByRole('button', { name: EN.lists.clearSearch }));
    expect(searchBox()).toHaveProperty('value', '');
    expect(cardTitles(OWNED)).toEqual(['Game 1', 'Game 2', 'Game 3', 'Hadès']);
    expect(banner()).toBeNull();
    await typeSearch('hades');
    await fireEvent.keyDown(searchBox(), { key: 'Escape' });
    expect(searchBox()).toHaveProperty('value', '');
    expect(banner()).toBeNull();
  });

  it('offers to add the title searched when no game of either list matches', async () => {
    await renderPages([ListsPage], games(), ready);
    await typeSearch('Hades');
    expect(within(banner()!).queryByRole('button', { name: EN.lists.addTitled('Hades') })).toBeNull();
    await typeSearch(' Zelda ');
    expect(banner()?.textContent).toContain(EN.lists.noGameMatches('Zelda'));
    await fireEvent.click(within(banner()!).getByRole('button', { name: EN.lists.addTitled('Zelda') }));
    const dialog = screen.getByRole('dialog', { name: EN.lists.addGame });
    expect(within(dialog).getByRole('textbox', { name: /Title/ })).toHaveProperty('value', 'Zelda');
  });

  it('starts « Add a game » from the search, and points out at once a game already there', async () => {
    await renderPages([ListsPage], games(), ready);
    await typeSearch('hades ii');
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.addGame }));
    const dialog = screen.getByRole('dialog', { name: EN.lists.addGame });
    expect(within(dialog).getByRole('textbox', { name: /Title/ })).toHaveProperty('value', 'hades ii');
    expect(within(dialog).getByText(EN.addGame.alreadyThere('Hades II'))).toBeTruthy();
  });
});

describe('Adding a game already in the library', () => {
  async function startAdding(title: string) {
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.addGame }));
    await fireEvent.input(screen.getByRole('textbox', { name: /Title/ }), { target: { value: title } });
  }

  it('says at once that the game is there, in either list, and cannot go further', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    await startAdding('game-11 ');
    expect(screen.getByRole('status').textContent).toContain(EN.addGame.alreadyThere('Game 11'));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: EN.addGame.search }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: EN.addGame.byHand }).disabled).toBe(true);
    // Enter does not search either
    await fireEvent.submit(screen.getByRole('textbox', { name: /Title/ }).closest('form') as HTMLFormElement);
    expect(deps.rawg.searches).toEqual([]);
  });

  it('lets the user go on once the title is another one', async () => {
    await renderPages([ListsPage], collection(), ready);
    await startAdding('Game 2');
    expect(screen.queryByRole('status')).toBeTruthy();
    await fireEvent.input(screen.getByRole('textbox', { name: /Title/ }), { target: { value: 'Game 2 Remastered' } });
    expect(screen.queryByText(EN.addGame.alreadyThere('Game 2'))).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: EN.addGame.byHand }).disabled).toBe(false);
  });

  it('refuses in the sheet the title of a search result already in the library', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    deps.rawg.willAnswer([candidate(9767, 'Game 12')]);
    await startAdding('Game12');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.search }));
    const picker = await screen.findByRole('dialog', { name: EN.metadata.pickerTitle('RAWG') });
    await fireEvent.click(within(picker).getByRole('button', { name: `${EN.metadata.choose} Game 12` }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    expect(within(sheet).getByText(EN.gameSheet.sameGame('Game 12', 'title'))).toBeTruthy();
    expect(within(sheet).getByRole<HTMLButtonElement>('button', { name: EN.common.save }).disabled).toBe(true);
  });

  it('shows the refusal of the use case with what to do, and keeps the sheet open', async () => {
    const { deps, logger } = await renderPages([ListsPage], collection(), ready);
    deps.rawg.willAnswer([candidate(9767, 'Game 12')]);
    await startAdding('Game12');
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.search }));
    const picker = await screen.findByRole('dialog', { name: EN.metadata.pickerTitle('RAWG') });
    await fireEvent.click(within(picker).getByRole('button', { name: `${EN.metadata.choose} Game 12` }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    // Enter in a field saves even while the button is off: the use case refuses
    await fireEvent.submit(within(sheet).getByRole('textbox', { name: /Title/ }).closest('form') as HTMLFormElement);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(EN.errors.duplicateGame('Game 12', 'title').message);
    expect(alert.textContent).toContain(EN.errors.duplicateGame('Game 12', 'title').action);
    expect(screen.getByRole('dialog', { name: EN.gameSheet.addTitle })).toBeTruthy();
    expect(deps.games.all()).toHaveLength(6);
    expect(logger.entries).toContainEqual({ level: 'info', message: expect.stringContaining('DuplicateGameError') });
    expect(logger.entries.filter((entry) => entry.level === 'error')).toEqual([]);
  });
});

describe('Adding a game whose RAWG id is already in the library', () => {
  it('points out the game already there, under its own title, and cannot save', async () => {
    const games = [...collection().slice(0, 5), storedGame(21, { title: 'Witcher 3', manualRank: rank(4), rawgId: 3328 })];
    const { deps } = await renderPages([ListsPage], games, ready);
    deps.rawg.willAnswer([candidate(3328, 'The Witcher 3: Wild Hunt')]);
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.addGame }));
    await fireEvent.input(screen.getByRole('textbox', { name: /Title/ }), { target: { value: 'The Witcher 3: Wild Hunt' } });
    // The typed title is a new one: the dialog lets the search go
    expect(screen.queryByRole('status')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.search }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    expect(within(sheet).getByText(EN.gameSheet.sameGame('Witcher 3', 'rawgId'))).toBeTruthy();
    expect(within(sheet).getByRole<HTMLButtonElement>('button', { name: EN.common.save }).disabled).toBe(true);
  });
});
