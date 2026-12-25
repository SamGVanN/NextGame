/*
 * Game sheet, opened from the Lists page: saving what changed, the verdict of a finished game,
 * the choices of the reference lists, metadata from RAWG and IGDB, deletion, the RAWG link, the
 * HowLongToBeat search and the Metascore beside the title, which searches Metacritic.
 */

import { fireEvent, screen, waitFor, within } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { createMinutes } from '../../../domain/value-objects/Minutes';
import { EN } from '../../../presentation/i18n/en';
import { RAWG_HOME, hltbSearchUrl, metacriticSearchUrl } from '../../../presentation/links';
import ListsPage from '../../../presentation/pages/ListsPage.svelte';
import { GENRE_RPG, PLATFORM_PC, SOURCE_STEAM, rank } from '../../domain/gameFactory';
import {
  GENRE_ARCHIVED,
  PLATFORM_ARCHIVED,
  PLATFORM_SWITCH,
  SOURCE_ARCHIVED,
  collection,
  storedGame,
  testId,
} from '../../application/testDependencies';
import { openChoices } from '../multiSelect';
import { candidate, cardTitles, renderPages } from './pageTest';

const ready = () => screen.getByRole('list', { name: EN.gameLists.owned });

async function openSheet(title: string): Promise<HTMLElement> {
  await fireEvent.click(screen.getByRole('button', { name: EN.lists.open(title) }));
  return screen.getByRole('dialog', { name: title });
}

function optionLabels(sheet: HTMLElement, label: string): string[] {
  return [...within(sheet).getByLabelText<HTMLSelectElement>(label).options].map((option) => option.text);
}

function stored(deps: { games: { all(): { id: string }[] } }, n: number) {
  return deps.games.all().find((game) => game.id === testId(n));
}

describe('Game sheet', () => {
  it('shows the stored values, durations in hours', async () => {
    await renderPages([ListsPage], [storedGame(1, { hltbMain: createMinutes(750), notes: 'Great' })], ready);
    const sheet = await openSheet('Game 1');
    expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.hltbMain).value).toBe('12.5');
    expect(within(sheet).getByLabelText<HTMLTextAreaElement>(EN.fields.notes).value).toBe('Great');
    expect(within(sheet).getByLabelText<HTMLSelectElement>(EN.fields.platform).value).toBe(PLATFORM_PC);
  });

  it('shows the banner across the top and the cover on it, where the card shows the cover', async () => {
    const cover = 'https://images.igdb.com/1.jpg';
    const banner = 'https://media.rawg.io/1.jpg';
    await renderPages([ListsPage], [storedGame(1, { coverUrl: cover, bannerUrl: banner })], ready);
    const thumbnail = within(screen.getByRole('button', { name: EN.lists.open('Game 1') })).getByRole('img');
    expect(thumbnail.getAttribute('src')).toBe(cover);
    expect(thumbnail.getAttribute('data-fit')).toBe('cover');
    const sheet = await openSheet('Game 1');
    expect(within(sheet).getByRole('img', { name: EN.lists.bannerAlt('Game 1') }).getAttribute('src')).toBe(banner);
    expect(within(sheet).getByRole('img', { name: EN.lists.coverAlt('Game 1') }).getAttribute('src')).toBe(cover);
    expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.bannerUrl).value).toBe(banner);
  });

  it('shows the banner on the card of a game without cover, and a plain band in a sheet without banner', async () => {
    const banner = 'https://media.rawg.io/1.jpg';
    await renderPages([ListsPage], [storedGame(1, { bannerUrl: banner }), storedGame(2)], ready);
    const thumbnail = within(screen.getByRole('button', { name: EN.lists.open('Game 1') })).getByRole('img');
    expect(thumbnail.getAttribute('src')).toBe(banner);
    const sheet = await openSheet('Game 2');
    expect(within(sheet).queryByRole('img', { name: EN.lists.bannerAlt('Game 2') })).toBeNull();
    expect(within(sheet).getByTestId('banner-placeholder')).toBeTruthy();
  });

  it('points out a platform still to choose, and saves the game without it', async () => {
    const { deps } = await renderPages([ListsPage], [storedGame(1, { platformId: null, sourceId: SOURCE_STEAM })], ready);
    const sheet = await openSheet('Game 1');
    const platform = within(sheet).getByLabelText<HTMLSelectElement>(EN.fields.platform);
    expect(platform.value).toBe('');
    expect(within(sheet).getByText(EN.common.notSetYet)).toBeTruthy();
    expect(platform.getAttribute('aria-describedby')).toBe(within(sheet).getByText(EN.common.notSetYet).id);
    await fireEvent.input(within(sheet).getByLabelText(EN.fields.notes), { target: { value: 'Later' } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(stored(deps, 1)).toMatchObject({ notes: 'Later', platformId: null }));
  });

  it('points out the source of an owned game only', async () => {
    await renderPages([ListsPage], [storedGame(1), storedGame(2, { owned: false })], ready);
    const owned = await openSheet('Game 1');
    expect(within(owned).getByText(EN.common.notSetYet)).toBeTruthy();
    await fireEvent.change(within(owned).getByLabelText(EN.fields.source), { target: { value: SOURCE_STEAM } });
    expect(within(owned).queryByText(EN.common.notSetYet)).toBeNull();
    await fireEvent.click(within(owned).getByRole('button', { name: EN.common.cancel }));
    const wished = await openSheet('Game 2');
    expect(within(wished).queryByText(EN.common.notSetYet)).toBeNull();
  });

  it('saves what changed, in minutes, and closes', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 2');
    await fireEvent.input(within(sheet).getByLabelText(EN.fields.hltbMainExtra), { target: { value: '30.5' } });
    await fireEvent.input(within(sheet).getByLabelText(EN.fields.notes), { target: { value: 'Next one' } });
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.platform), { target: { value: PLATFORM_SWITCH } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Game 2' })).toBeNull());
    expect(stored(deps, 2)).toMatchObject({ hltbMainExtra: 1830, notes: 'Next one', platformId: PLATFORM_SWITCH });
    expect(screen.getByText(EN.gameSheet.saved)).toBeTruthy();
    expect(screen.getByRole('button', { name: EN.lists.open('Game 2') }).textContent).toContain('30.5 h');
  });

  it('discards the changes when cancelled', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 2');
    await fireEvent.input(within(sheet).getByLabelText(EN.fields.notes), { target: { value: 'Lost' } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.cancel }));
    expect(stored(deps, 2)).toMatchObject({ notes: '' });
  });

  it('closes without saving when nothing changed', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const before = stored(deps, 2);
    const sheet = await openSheet('Game 2');
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Game 2' })).toBeNull());
    expect(stored(deps, 2)).toEqual(before);
  });

  it('brings the verdict up below the banner and the title once the game is finished, then moves it out of the ranked games', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 2');
    const title = within(sheet).getByRole('textbox', { name: /Title/ });
    const verdictBefore = within(sheet).getByRole('region', { name: EN.gameSheet.sections.verdict });
    expect(title.compareDocumentPosition(verdictBefore) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.status), { target: { value: 'finished' } });
    const verdict = within(sheet).getByRole('region', { name: EN.gameSheet.sections.verdict });
    // Below the banner and the title, above the rest of the sheet
    expect(title.compareDocumentPosition(verdict) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const game = within(sheet).getByRole('region', { name: EN.gameSheet.sections.game });
    expect(verdict.compareDocumentPosition(game) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(sheet).getByTestId('banner-placeholder').compareDocumentPosition(verdict) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await fireEvent.input(within(verdict).getByLabelText(EN.fields.rating), { target: { value: '8.5' } });
    await fireEvent.input(within(verdict).getByLabelText(EN.fields.timePlayed), { target: { value: '40' } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(cardTitles(EN.gameLists.owned)).toEqual(['Game 1', 'Game 3']));
    expect(stored(deps, 2)).toMatchObject({ status: 'finished', manualRank: null, rating: 8.5, timePlayed: 2400 });
    expect(screen.getByText(EN.lists.finished(2))).toBeTruthy();
  });

  it('groups the notes with the rating and time played, at the end of the sheet, and brings them up together', async () => {
    await renderPages([ListsPage], [storedGame(1, { notes: 'Great' })], ready);
    const sheet = await openSheet('Game 1');
    const verdict = within(sheet).getByRole('region', { name: EN.gameSheet.sections.verdict });
    expect(within(verdict).getByLabelText<HTMLTextAreaElement>(EN.fields.notes).value).toBe('Great');
    const external = within(sheet).getByRole('region', { name: EN.gameSheet.sections.externalData });
    expect(external.compareDocumentPosition(verdict) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.status), { target: { value: 'abandoned' } });
    const first = within(sheet).getByRole('region', { name: EN.gameSheet.sections.verdict });
    expect(within(first).getByLabelText<HTMLTextAreaElement>(EN.fields.notes).value).toBe('Great');
    expect(within(first).getByLabelText(EN.fields.rating)).toBeTruthy();
    expect(within(sheet).getAllByLabelText(EN.fields.notes)).toHaveLength(1);
  });

  it('keeps the ids, the image URLs and the searches of RAWG and IGDB in the external data, the Metascore beside the title', async () => {
    await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    const external = within(sheet).getByRole('region', { name: EN.gameSheet.sections.externalData });
    for (const label of [EN.fields.rawgId, EN.fields.igdbId, EN.fields.coverUrl, EN.fields.bannerUrl]) {
      expect(within(external).getByLabelText(label)).toBeTruthy();
    }
    expect(within(external).getByRole('button', { name: EN.metadata.searchRawg })).toBeTruthy();
    expect(within(sheet).getAllByLabelText(EN.fields.metascore)).toEqual([within(sheet).getByTestId('metascore-tile')]);
  });

  it('moves a game to the wish list and drops its source', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    const source = within(sheet).getByLabelText<HTMLSelectElement>(EN.fields.source);
    expect(source.value).toBe(SOURCE_STEAM);
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.list), { target: { value: 'wishlist' } });
    expect(source.disabled).toBe(true);
    expect(source.value).toBe('');
    expect(within(sheet).getByText(EN.gameSheet.sourceNeedsOwned)).toBeTruthy();
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(cardTitles(EN.gameLists.wishlist)).toEqual(['Game 11', 'Game 12', 'Game 1']));
    expect(stored(deps, 1)).toMatchObject({ owned: false, sourceId: null });
  });

  it('moves a wish-list game to the top of Owned, as "Got it" does', async () => {
    await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 11');
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.list), { target: { value: 'owned' } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(cardTitles(EN.gameLists.owned)).toEqual(['Game 11', 'Game 1', 'Game 2', 'Game 3']));
    expect(cardTitles(EN.gameLists.wishlist)).toEqual(['Game 12']);
  });

  it('keeps the sheet open with the typed values when saving fails', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 2');
    await fireEvent.input(within(sheet).getByLabelText(EN.fields.notes), { target: { value: 'Keep me' } });
    deps.games.failNext('save');
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    expect((await screen.findByRole('alert')).textContent).toContain('Simulated save failure');
    expect(screen.getByRole('dialog', { name: 'Game 2' })).toBeTruthy();
    expect(within(sheet).getByLabelText<HTMLTextAreaElement>(EN.fields.notes).value).toBe('Keep me');
  });
});

describe('Archived values in the sheet', () => {
  const usingArchived = storedGame(1, {
    platformId: PLATFORM_ARCHIVED,
    sourceId: SOURCE_ARCHIVED,
    genreIds: [GENRE_ARCHIVED, GENRE_RPG],
  });

  it('are still offered, and shown as such, on the game that uses them', async () => {
    await renderPages([ListsPage], [usingArchived, storedGame(2)], ready);
    const sheet = await openSheet('Game 1');
    expect(optionLabels(sheet, EN.fields.platform)).toEqual([EN.common.noSelection, 'PC', 'Switch', 'Dreamcast (archived)']);
    expect(within(sheet).getByLabelText<HTMLSelectElement>(EN.fields.platform).value).toBe(PLATFORM_ARCHIVED);
    expect(optionLabels(sheet, EN.fields.source)).toEqual([EN.common.noSelection, 'Steam', 'Origin (archived)']);
    const genres = within(sheet).getByRole('group', { name: EN.fields.genres });
    expect(within(genres).getByRole('button').textContent).toContain('Zombies (archived)');
    await openChoices(genres);
    expect(within(genres).getByLabelText<HTMLInputElement>('Zombies (archived)').checked).toBe(true);
  });

  it('are not offered to the other games', async () => {
    await renderPages([ListsPage], [usingArchived, storedGame(2)], ready);
    const sheet = await openSheet('Game 2');
    expect(optionLabels(sheet, EN.fields.platform)).toEqual([EN.common.noSelection, 'PC', 'Switch']);
    expect(optionLabels(sheet, EN.fields.source)).toEqual([EN.common.noSelection, 'Steam']);
    const genres = await openChoices(within(sheet).getByRole('group', { name: EN.fields.genres }));
    expect(within(genres).getByLabelText('RPG')).toBeTruthy();
    expect(within(genres).queryByLabelText(/Zombies/)).toBeNull();
  });

  it('are not offered to a new game', async () => {
    await renderPages([ListsPage], [usingArchived], ready);
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.addGame }));
    await fireEvent.input(screen.getByRole('textbox', { name: /Title/ }), { target: { value: 'Hades' } });
    await fireEvent.click(screen.getByRole('button', { name: EN.addGame.byHand }));
    const sheet = await screen.findByRole('dialog', { name: EN.gameSheet.addTitle });
    expect(optionLabels(sheet, EN.fields.platform)).toEqual([EN.common.noSelection, 'PC', 'Switch']);
  });
});

describe('Metadata in the sheet', () => {
  const filled = storedGame(1, { metascore: createMetascore(50) });

  async function searchRawg(sheet: HTMLElement): Promise<HTMLElement> {
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.metadata.searchRawg }));
    return screen.findByRole('dialog', { name: EN.metadata.reviewTitle('RAWG', 'Game 1') });
  }

  it('fills the empty fields and keeps a filled one that is not ticked', async () => {
    const { deps } = await renderPages([ListsPage], [filled], ready);
    deps.rawg.willAnswer([candidate(9767, 'Game 1', { metascore: createMetascore(87) })]);
    const sheet = await openSheet('Game 1');
    const review = await searchRawg(sheet);
    expect(within(review).getByRole('row', { name: /Metascore/ }).textContent).toContain('50');
    expect(within(review).getByRole('row', { name: /Banner URL/ }).textContent).toContain(EN.metadata.fill);
    expect(within(review).getByLabelText<HTMLInputElement>(EN.metadata.replace).checked).toBe(false);
    await fireEvent.click(within(review).getByRole('button', { name: EN.metadata.apply }));
    await waitFor(() => expect(stored(deps, 1)).toMatchObject({ rawgId: 9767 }));
    expect(stored(deps, 1)).toMatchObject({ metascore: 50, bannerUrl: 'https://media.rawg.io/9767.jpg', releaseDate: '2017-02-24' });
    // The sheet shows the stored game again, once read
    await waitFor(() => expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.rawgId).value).toBe('9767'));
    expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.metascore).value).toBe('50');
    expect(screen.getByText(EN.metadata.applied)).toBeTruthy();
  });

  it('replaces a filled field only when its box is ticked', async () => {
    const { deps } = await renderPages([ListsPage], [filled], ready);
    deps.rawg.willAnswer([candidate(9767, 'Game 1', { metascore: createMetascore(87) })]);
    const sheet = await openSheet('Game 1');
    const review = await searchRawg(sheet);
    await fireEvent.click(within(review).getByLabelText(EN.metadata.replace));
    await fireEvent.click(within(review).getByRole('button', { name: EN.metadata.apply }));
    await waitFor(() => expect(stored(deps, 1)).toMatchObject({ metascore: 87 }));
    await waitFor(() => expect(within(sheet).getByLabelText<HTMLInputElement>(EN.fields.metascore).value).toBe('87'));
  });

  it('changes nothing when the review is cancelled', async () => {
    const { deps } = await renderPages([ListsPage], [filled], ready);
    deps.rawg.willAnswer([candidate(9767, 'Game 1')]);
    const before = stored(deps, 1);
    const sheet = await openSheet('Game 1');
    const review = await searchRawg(sheet);
    await fireEvent.click(within(review).getByRole('button', { name: EN.common.cancel }));
    expect(stored(deps, 1)).toEqual(before);
  });

  it('says when a result brings nothing new', async () => {
    const same = storedGame(1, { metascore: createMetascore(87), rawgId: 9767, bannerUrl: 'https://media.rawg.io/9767.jpg', releaseDate: '2017-02-24' });
    const { deps } = await renderPages([ListsPage], [same], ready);
    deps.rawg.willAnswer([candidate(9767, 'Game 1')]);
    const review = await searchRawg(await openSheet('Game 1'));
    expect(within(review).getByText(EN.metadata.nothingNew)).toBeTruthy();
    expect(within(review).queryByRole('button', { name: EN.metadata.apply })).toBeNull();
  });

  it('cannot search while the sheet has unsaved changes', async () => {
    await renderPages([ListsPage], [filled], ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.input(within(sheet).getByLabelText(EN.fields.notes), { target: { value: 'typed' } });
    expect(within(sheet).getByRole<HTMLButtonElement>('button', { name: EN.metadata.searchRawg }).disabled).toBe(true);
    expect(within(sheet).getByRole<HTMLButtonElement>('button', { name: EN.metadata.searchIgdb }).disabled).toBe(true);
    expect(within(sheet).getByText(EN.metadata.saveFirst)).toBeTruthy();
  });

  it('completes from IGDB, after the user chose among the results', async () => {
    const { deps } = await renderPages([ListsPage], [filled], ready);
    deps.igdb.willAnswer([
      candidate(14593, 'Game 1', { provider: 'igdb', metascore: null }),
      candidate(14594, 'Game 1', { provider: 'igdb', metascore: null, platformNames: ['PlayStation Vita'] }),
    ]);
    const sheet = await openSheet('Game 1');
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.metadata.searchIgdb }));
    const picker = await screen.findByRole('dialog', { name: EN.metadata.pickerTitle('IGDB') });
    expect(within(picker).queryByText(EN.metadata.dataFrom)).toBeNull();
    await fireEvent.click(within(picker).getAllByRole('button', { name: `${EN.metadata.choose} Game 1` })[0]!);
    const review = await screen.findByRole('dialog', { name: EN.metadata.reviewTitle('IGDB', 'Game 1') });
    await fireEvent.click(within(review).getByRole('button', { name: EN.metadata.apply }));
    await waitFor(() => expect(stored(deps, 1)).toMatchObject({ igdbId: 14593, metascore: 50 }));
    expect(deps.rawg.searches).toEqual([]);
  });
});

describe('Deleting a game', () => {
  it('asks first, then deletes and closes the sheet', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 2');
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.gameSheet.delete }));
    const confirm = screen.getByRole('dialog', { name: EN.gameSheet.deleteConfirm.title });
    expect(confirm.textContent).toContain(EN.gameSheet.deleteConfirm.message('Game 2'));
    await fireEvent.click(within(confirm).getByRole('button', { name: EN.gameSheet.deleteConfirm.confirm }));
    await waitFor(() => expect(cardTitles(EN.gameLists.owned)).toEqual(['Game 1', 'Game 3']));
    expect(stored(deps, 2)).toBeUndefined();
    expect(screen.queryByRole('dialog', { name: 'Game 2' })).toBeNull();
    expect(screen.getByText(EN.gameSheet.deleted('Game 2'))).toBeTruthy();
  });

  it('keeps the game when the deletion is cancelled', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 2');
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.gameSheet.delete }));
    const confirm = screen.getByRole('dialog', { name: EN.gameSheet.deleteConfirm.title });
    await fireEvent.click(within(confirm).getByRole('button', { name: EN.common.cancel }));
    expect(stored(deps, 2)).toBeDefined();
    expect(screen.getByRole('dialog', { name: 'Game 2' })).toBeTruthy();
  });
});

describe('Link to RAWG', () => {
  it('opens the home page of RAWG in the browser', async () => {
    const { links } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.click(within(sheet).getByRole('link', { name: 'RAWG' }));
    expect(links.opened).toEqual([RAWG_HOME]);
  });

  it('shows why the page could not be opened', async () => {
    const { links } = await renderPages([ListsPage], collection(), ready);
    links.failNext(new Error('Could not open https://rawg.io/ in the browser: no browser'));
    await fireEvent.click(screen.getByRole('link', { name: 'RAWG' }));
    expect((await screen.findByRole('alert')).textContent).toContain('no browser');
  });
});

describe('Link to the HowLongToBeat search', () => {
  it('searches the title of the game on HowLongToBeat, in the browser', async () => {
    const { links } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.click(within(sheet).getByRole('link', { name: EN.gameSheet.searchHltb }));
    expect(links.opened).toEqual(['https://howlongtobeat.com/?q=Game%201']);
  });

  it('searches the title as typed, before it is saved', async () => {
    const { links } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.input(within(sheet).getByRole('textbox', { name: /Title/ }), { target: { value: "  Baldur's Gate 3 " } });
    await fireEvent.click(within(sheet).getByRole('link', { name: EN.gameSheet.searchHltb }));
    expect(links.opened).toEqual([hltbSearchUrl("Baldur's Gate 3")]);
  });

  it('is not offered without a title', async () => {
    await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.input(within(sheet).getByRole('textbox', { name: /Title/ }), { target: { value: '   ' } });
    expect(within(sheet).queryByRole('link', { name: EN.gameSheet.searchHltb })).toBeNull();
  });

  it('encodes the title, so that it stays one search', () => {
    expect(hltbSearchUrl(' Ratchet & Clank: Rift Apart? ')).toBe(
      'https://howlongtobeat.com/?q=Ratchet%20%26%20Clank%3A%20Rift%20Apart%3F'
    );
  });

  it('shows why the page could not be opened', async () => {
    const { links } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    links.failNext(new Error('Could not open https://howlongtobeat.com/?q=Game%201 in the browser: no browser'));
    await fireEvent.click(within(sheet).getByRole('link', { name: EN.gameSheet.searchHltb }));
    expect((await screen.findByRole('alert')).textContent).toContain('no browser');
  });
});

describe('Metascore beside the title', () => {
  const tile = (sheet: HTMLElement) => within(sheet).getByLabelText<HTMLInputElement>(EN.fields.metascore);

  it('shows the Metascore large, coloured as Metacritic does', async () => {
    await renderPages([ListsPage], [storedGame(1, { metascore: createMetascore(88) }), storedGame(2, { metascore: createMetascore(42) })], ready);
    const good = await openSheet('Game 1');
    expect(tile(good).value).toBe('88');
    expect(tile(good).dataset.tone).toBe('success');
    await fireEvent.click(within(good).getByRole('button', { name: EN.common.cancel }));
    const bad = await openSheet('Game 2');
    expect(tile(bad).dataset.tone).toBe('danger');
  });

  it('is the field where the Metascore is typed, coloured as typed, and saved with the game', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.input(tile(sheet), { target: { value: '' } });
    expect(tile(sheet).dataset.tone).toBe('none');
    expect(tile(sheet).placeholder).toBe(EN.common.notSet);
    await fireEvent.input(tile(sheet), { target: { value: '150' } });
    expect(tile(sheet).dataset.tone).toBe('none');
    await fireEvent.input(tile(sheet), { target: { value: '60' } });
    expect(tile(sheet).dataset.tone).toBe('warning');
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(stored(deps, 1)).toMatchObject({ metascore: 60 }));
  });

  it('searches the title on Metacritic, in the browser', async () => {
    const { links } = await renderPages([ListsPage], [storedGame(1, { metascore: createMetascore(88) })], ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.click(within(sheet).getByRole('link', { name: EN.gameSheet.searchMetacritic }));
    expect(links.opened).toEqual(['https://www.metacritic.com/search/Game%201/?category=13']);
  });

  it('offers no Metacritic search without a title, and the field stays', async () => {
    await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.input(within(sheet).getByRole('textbox', { name: /Title/ }), { target: { value: '   ' } });
    expect(within(sheet).queryByRole('link', { name: EN.gameSheet.searchMetacritic })).toBeNull();
    expect(tile(sheet)).toBeTruthy();
  });

  it('encodes the title, so that it stays one search', () => {
    expect(metacriticSearchUrl(' Ratchet & Clank: Rift Apart? ')).toBe(
      'https://www.metacritic.com/search/Ratchet%20%26%20Clank%3A%20Rift%20Apart%3F/?category=13'
    );
  });

  it('shows why the page could not be opened', async () => {
    const { links } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    links.failNext(new Error('Could not open the Metacritic search in the browser: no browser'));
    await fireEvent.click(within(sheet).getByRole('link', { name: EN.gameSheet.searchMetacritic }));
    expect((await screen.findByRole('alert')).textContent).toContain('no browser');
  });
});

describe('Title or id of another game', () => {
  it('cannot be given to a game: the sheet says so and does not save', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.input(within(sheet).getByRole('textbox', { name: /Title/ }), { target: { value: 'GAME 11' } });
    expect(within(sheet).getByText(EN.gameSheet.sameGame('Game 11', 'title'))).toBeTruthy();
    expect(within(sheet).getByRole<HTMLButtonElement>('button', { name: EN.common.save }).disabled).toBe(true);
    expect(stored(deps, 1)).toMatchObject({ title: 'Game 1' });
  });

  it('is not the own title of the game, written another way', async () => {
    const { deps } = await renderPages([ListsPage], collection(), ready);
    const sheet = await openSheet('Game 1');
    await fireEvent.input(within(sheet).getByRole('textbox', { name: /Title/ }), { target: { value: 'GAME 1' } });
    expect(within(sheet).queryByText(/already in your lists/)).toBeNull();
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(stored(deps, 1)).toMatchObject({ title: 'GAME 1' }));
  });

  it('leaves editable two games stored with the same title before the rule', async () => {
    const twins = [storedGame(1, { title: 'Hades' }), storedGame(2, { title: 'hades', manualRank: rank(2) })];
    const { deps } = await renderPages([ListsPage], twins, ready);
    const sheet = await openSheet('hades');
    expect(within(sheet).queryByText(/already in your lists/)).toBeNull();
    await fireEvent.input(within(sheet).getByLabelText(EN.fields.notes), { target: { value: 'Duplicate' } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    await waitFor(() => expect(stored(deps, 2)).toMatchObject({ notes: 'Duplicate' }));
  });
});

describe('RAWG or IGDB id of another game', () => {
  const library = () => [
    storedGame(1, { rawgId: 3328 }),
    storedGame(2, { manualRank: rank(2), igdbId: 1942 }),
    storedGame(3, { manualRank: rank(3) }),
  ];

  it.each([
    { field: EN.fields.rawgId, value: '3328', other: 'Game 1', by: 'rawgId' as const },
    { field: EN.fields.igdbId, value: '1942', other: 'Game 2', by: 'igdbId' as const },
  ])('cannot be given to a game by hand: $by', async ({ field, value, other, by }) => {
    const { deps } = await renderPages([ListsPage], library(), ready);
    const sheet = await openSheet('Game 3');
    await fireEvent.input(within(sheet).getByLabelText(field), { target: { value } });
    expect(within(sheet).getByText(EN.gameSheet.sameGame(other, by))).toBeTruthy();
    expect(within(sheet).getByRole<HTMLButtonElement>('button', { name: EN.common.save }).disabled).toBe(true);
    expect(stored(deps, 3)).toMatchObject({ rawgId: null, igdbId: null });
  });

  it('is refused when it comes with a search result, and the game is left unchanged', async () => {
    const { deps } = await renderPages([ListsPage], library(), ready);
    deps.rawg.willAnswer([candidate(3328, 'Game 3')]);
    const sheet = await openSheet('Game 3');
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.metadata.searchRawg }));
    const review = await screen.findByRole('dialog', { name: EN.metadata.reviewTitle('RAWG', 'Game 3') });
    await fireEvent.click(within(review).getByRole('button', { name: EN.metadata.apply }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(EN.errors.duplicateGame('Game 1', 'rawgId').message);
    expect(stored(deps, 3)).toMatchObject({ rawgId: null, bannerUrl: null });
  });
});
