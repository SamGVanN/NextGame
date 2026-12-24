/*
 * Ranking page: both lists ranked together, each filter alone and combined with the position in
 * the filtered view, the finished games apart on demand, and the ranking that follows a drag and
 * drop in the lists. On the real use cases over the in-memory storage.
 */

import { fireEvent, screen, waitFor, within } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import { EN } from '../../../presentation/i18n/en';
import ListsPage from '../../../presentation/pages/ListsPage.svelte';
import RankingPage from '../../../presentation/pages/RankingPage.svelte';
import { GENRE_ACTION, GENRE_RPG, SOURCE_STEAM, rank } from '../../domain/gameFactory';
import { GENRE_ARCHIVED, PLATFORM_ARCHIVED, PLATFORM_SWITCH, storedGame } from '../../application/testDependencies';
import { openChoices, toggleChoice } from '../multiSelect';
import { dragInList, renderPages, restartOn } from './pageTest';

const RANKING = EN.pages.ranking.title;
const score = createMetascore;

/**
 * Owned: Hades 1, Celeste 2, Diablo 3. Wish list: Silksong 1, Divinity 2, Old Game 3.
 * Finished: Portal. Ranking: Hades, Celeste, Silksong, Diablo, Divinity, Old Game.
 */
function library() {
  return [
    storedGame(1, { title: 'Hades', manualRank: rank(1), sourceId: SOURCE_STEAM, genreIds: [GENRE_ACTION], gameModes: ['solo'], metascore: score(93), status: 'playing' }),
    storedGame(2, { title: 'Celeste', manualRank: rank(2), platformId: PLATFORM_SWITCH, genreIds: [GENRE_ACTION], gameModes: ['solo'], metascore: score(92) }),
    storedGame(3, { title: 'Diablo', manualRank: rank(3), sourceId: SOURCE_STEAM, genreIds: [GENRE_RPG], gameModes: ['coop', 'solo'], metascore: score(70), releaseState: 'early_access', status: 'started' }),
    storedGame(11, { title: 'Silksong', owned: false, manualRank: rank(1), genreIds: [GENRE_ACTION], gameModes: ['solo'], releaseState: 'tba' }),
    storedGame(12, { title: 'Divinity', owned: false, manualRank: rank(2), genreIds: [GENRE_RPG], gameModes: ['coop'], metascore: score(90), status: 'later' }),
    storedGame(13, { title: 'Old Game', owned: false, manualRank: rank(3), platformId: PLATFORM_ARCHIVED, genreIds: [GENRE_ARCHIVED], metascore: score(60) }),
    storedGame(20, { title: 'Portal', status: 'finished', manualRank: null, sourceId: SOURCE_STEAM, metascore: score(90) }),
  ];
}

const ready = () => screen.getByRole('table', { name: RANKING });

/** The cells of each row of a table */
function rows(name: string): string[][] {
  return within(screen.getByRole('table', { name }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent?.trim() ?? ''));
}

/**
 * Title of each ranked game as shown, with its rank, and its # in the table when they differ
 * (filtered or sorted view): "4/2 Diablo" is ranked 4th and shown 2nd
 */
function ranking(): string[] {
  return rows(RANKING).map(([shown = '', rank = '', title = '']) =>
    rank === shown ? `${rank} ${title}` : `${rank}/${shown} ${title}`
  );
}

function filters() {
  return within(screen.getByRole('region', { name: EN.ranking.filters.label }));
}

/** The games on the podium, in ranking order, with their place */
function podium(): string[] {
  const top = screen.queryByRole('region', { name: EN.ranking.podium.label });
  if (top === null) return [];
  return within(top)
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? '');
}

async function tick(group: string, option: string): Promise<void> {
  await toggleChoice(filters().getByRole('group', { name: group }), option);
}

/** A filter of the ranking, opened to show its choices */
async function filterGroup(group: string) {
  return within(await openChoices(filters().getByRole('group', { name: group })));
}

describe('Ranking page', () => {
  it('ranks both lists together, with the columns of the workbook', async () => {
    await renderPages([RankingPage], library(), ready);
    expect(ranking()).toEqual(['1 Hades', '2 Celeste', '3 Silksong', '4 Diablo', '5 Divinity', '6 Old Game']);
    expect(rows(RANKING)[0]).toEqual(['1', '1', 'Hades', EN.ranking.ownedValue.yes, '93', '—', '—']);
    expect(rows(RANKING)[2]).toEqual(['3', '3', 'Silksong', EN.ranking.ownedValue.no, '—', '—', '—']);
    expect(screen.getByText(EN.ranking.count(6, 6))).toBeTruthy();
  });

  it('says when there is nothing to rank', async () => {
    await renderPages([RankingPage], [], () => screen.getByText(EN.ranking.empty));
  });

  it('opens the sheet of a game from its title', async () => {
    await renderPages([RankingPage], library(), ready);
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.open('Diablo') }));
    expect(screen.getByRole('dialog', { name: 'Diablo' })).toBeTruthy();
  });
});

describe('Filters of the ranking', () => {
  it('put the platform first, then the source', async () => {
    await renderPages([RankingPage], library(), ready);
    const platform = filters().getByRole('group', { name: EN.fields.platform });
    const source = filters().getByRole('group', { name: EN.fields.source });
    const firstChoice = filters().getAllByRole('group').find((group) => group.tagName === 'FIELDSET');
    expect(firstChoice).toBe(platform);
    expect(platform.compareDocumentPosition(source) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keep the owned games only, leaving out the wish list, until unticked or cleared', async () => {
    await renderPages([RankingPage], library(), ready);
    const ownedOnly = filters().getByLabelText<HTMLInputElement>(EN.ranking.filters.ownedOnly);
    expect(ownedOnly.checked).toBe(false);
    await fireEvent.click(ownedOnly);
    expect(ranking()).toEqual(['1 Hades', '2 Celeste', '4/3 Diablo']);
    expect(screen.getByText(EN.ranking.count(3, 6))).toBeTruthy();
    await fireEvent.click(ownedOnly);
    expect(ranking()).toHaveLength(6);
    await fireEvent.click(ownedOnly);
    await fireEvent.click(filters().getByRole('button', { name: EN.ranking.filters.reset }));
    expect(ranking()).toHaveLength(6);
    expect(filters().getByLabelText<HTMLInputElement>(EN.ranking.filters.ownedOnly).checked).toBe(false);
  });

  it('keep the games of a source, and give their position in the filtered view', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.source, 'Steam');
    expect(ranking()).toEqual(['1 Hades', '4/2 Diablo']);
    expect(screen.getByText(EN.ranking.count(2, 6))).toBeTruthy();
  });

  it('keep the games without source, the wish list included', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.source, EN.ranking.filters.noSource);
    expect(ranking()).toEqual(['2/1 Celeste', '3/2 Silksong', '5/3 Divinity', '6/4 Old Game']);
  });

  it('keep the games of a status', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.status, EN.playStatus.todo);
    expect(ranking()).toEqual(['2/1 Celeste', '3/2 Silksong', '6/3 Old Game']);
  });

  it('keep the games of a release state', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.releaseState, EN.releaseState.early_access);
    expect(ranking()).toEqual(['4/1 Diablo']);
  });

  it('keep the games of a platform', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.platform, 'Switch');
    expect(ranking()).toEqual(['2/1 Celeste']);
  });

  it('keep the games from a Metascore, a game without Metascore left out', async () => {
    await renderPages([RankingPage], library(), ready);
    await fireEvent.input(filters().getByLabelText(EN.ranking.filters.metascoreMin), { target: { value: '90' } });
    expect(ranking()).toEqual(['1 Hades', '2 Celeste', '5/3 Divinity']);
  });

  it('keep the games up to a Metascore', async () => {
    await renderPages([RankingPage], library(), ready);
    await fireEvent.input(filters().getByLabelText(EN.ranking.filters.metascoreMax), { target: { value: '70' } });
    expect(ranking()).toEqual(['4/1 Diablo', '6/2 Old Game']);
  });

  it('keep the games of a game mode', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.gameModes, EN.gameMode.coop);
    expect(ranking()).toEqual(['4/1 Diablo', '5/2 Divinity']);
  });

  it('keep the games of a genre', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.genres, 'RPG');
    expect(ranking()).toEqual(['4/1 Diablo', '5/2 Divinity']);
  });

  it('search in the titles, without case or accents', async () => {
    await renderPages([RankingPage], library(), ready);
    await fireEvent.input(filters().getByLabelText(EN.ranking.filters.search), { target: { value: 'DÍ' } });
    expect(ranking()).toEqual(['4/1 Diablo', '5/2 Divinity']);
  });

  it('combine: each criterion narrows the others, values of one criterion add up', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.genres, 'RPG');
    await tick(EN.fields.genres, 'Action');
    expect(ranking()).toEqual(['1 Hades', '2 Celeste', '3 Silksong', '4 Diablo', '5 Divinity']);
    await tick(EN.fields.source, 'Steam');
    expect(ranking()).toEqual(['1 Hades', '4/2 Diablo']);
    await fireEvent.input(filters().getByLabelText(EN.ranking.filters.metascoreMax), { target: { value: '80' } });
    expect(ranking()).toEqual(['4/1 Diablo']);
  });

  it('say when no game matches, and clear back to the whole ranking', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.platform, 'Switch');
    await tick(EN.fields.genres, 'RPG');
    expect(screen.getByText(EN.ranking.noMatch)).toBeTruthy();
    await fireEvent.click(filters().getByRole('button', { name: EN.ranking.filters.reset }));
    expect(ranking()).toEqual(['1 Hades', '2 Celeste', '3 Silksong', '4 Diablo', '5 Divinity', '6 Old Game']);
    expect(filters().getByRole<HTMLButtonElement>('button', { name: EN.ranking.filters.reset }).disabled).toBe(true);
  });

  it('offer an archived value while a game uses it, marked, and not the unused ones', async () => {
    await renderPages([RankingPage], library(), ready);
    expect((await filterGroup(EN.fields.platform)).getByLabelText('Dreamcast (archived)')).toBeTruthy();
    expect((await filterGroup(EN.fields.genres)).getByLabelText('Zombies (archived)')).toBeTruthy();
    expect((await filterGroup(EN.fields.source)).queryByLabelText(/Origin/)).toBeNull();
    await tick(EN.fields.platform, 'Dreamcast (archived)');
    expect(ranking()).toEqual(['6/1 Old Game']);
  });
});

describe('Finished games in the ranking', () => {
  it('are hidden by default, and shown apart without position by the switch', async () => {
    await renderPages([RankingPage], library(), ready);
    expect(screen.queryByRole('table', { name: EN.ranking.finishedTitle })).toBeNull();
    await fireEvent.click(screen.getByLabelText(EN.ranking.showFinished));
    await waitFor(() => expect(screen.getByRole('table', { name: EN.ranking.finishedTitle })).toBeTruthy());
    expect(rows(EN.ranking.finishedTitle)).toEqual([['Portal', EN.ranking.ownedValue.yes, '90', '—', '—']]);
    expect(ranking()).toHaveLength(6);
    await fireEvent.click(screen.getByLabelText(EN.ranking.showFinished));
    await waitFor(() => expect(screen.queryByRole('table', { name: EN.ranking.finishedTitle })).toBeNull());
  });

  it('follow the filters too', async () => {
    await renderPages([RankingPage], library(), ready);
    await fireEvent.click(screen.getByLabelText(EN.ranking.showFinished));
    await waitFor(() => expect(screen.getByRole('table', { name: EN.ranking.finishedTitle })).toBeTruthy());
    await tick(EN.fields.platform, 'Switch');
    expect(screen.queryByRole('table', { name: EN.ranking.finishedTitle })).toBeNull();
  });

  it('a game set to Finished leaves the ranking, the others move up, and the switch shows it apart', async () => {
    await renderPages([RankingPage], library(), ready);
    await fireEvent.click(screen.getByRole('button', { name: EN.lists.open('Celeste') }));
    const sheet = screen.getByRole('dialog', { name: 'Celeste' });
    await fireEvent.change(within(sheet).getByLabelText(EN.fields.status), { target: { value: 'finished' } });
    await fireEvent.click(within(sheet).getByRole('button', { name: EN.common.save }));
    // Diablo becomes 2nd owned game: score 2, ahead of Silksong (score 2, not owned)
    await waitFor(() => expect(ranking()).toEqual(['1 Hades', '2 Diablo', '3 Silksong', '4 Divinity', '5 Old Game']));
    await fireEvent.click(screen.getByLabelText(EN.ranking.showFinished));
    await waitFor(() => expect(rows(EN.ranking.finishedTitle).map((cells) => cells[0])).toEqual(['Celeste', 'Portal']));
  });
});

describe('Ranking and drag and drop', () => {
  it('follows a move in the lists at once', async () => {
    await renderPages([ListsPage, RankingPage], library(), ready);
    dragInList(EN.gameLists.owned, 2, 0);
    await waitFor(() =>
      expect(ranking()).toEqual(['1 Diablo', '2 Hades', '3 Silksong', '4 Celeste', '5 Divinity', '6 Old Game'])
    );
  });
});

describe('Sort of the ranking table (issue #7)', () => {
  const [FIRST, SECOND, THIRD] = EN.ranking.podium.places;
  const ORDER = ['1 Hades', '2 Celeste', '3 Silksong', '4 Diablo', '5 Divinity', '6 Old Game'];

  /** Clicks the header of a column of a table */
  async function sortBy(column: string, table = RANKING): Promise<void> {
    await fireEvent.click(within(screen.getByRole('table', { name: table })).getByRole('button', { name: column }));
  }

  function header(column: string, table = RANKING): HTMLElement {
    return within(screen.getByRole('table', { name: table })).getByRole('columnheader', { name: column });
  }

  const notice = () => screen.queryByRole('status');

  it('starts in ranking order, without notice', async () => {
    await renderPages([RankingPage], library(), ready);
    expect(ranking()).toEqual(ORDER);
    expect(header(EN.ranking.columns.rank).getAttribute('aria-sort')).toBe('ascending');
    expect(notice()).toBeNull();
  });

  it('sorts by Metascore, best first, keeps the positions, puts the game without Metascore last', async () => {
    await renderPages([RankingPage], library(), ready);
    await sortBy(EN.ranking.columns.metascore);
    expect(ranking()).toEqual(['1 Hades', '2 Celeste', '5/3 Divinity', '4 Diablo', '6/5 Old Game', '3/6 Silksong']);
    expect(header(EN.ranking.columns.metascore).getAttribute('aria-sort')).toBe('descending');
    expect(header(EN.ranking.columns.rank).getAttribute('aria-sort')).toBeNull();
    expect(notice()?.textContent).toContain(EN.ranking.sort.notice('Metascore'));
    expect(notice()?.textContent).toContain(EN.ranking.sort.missing(1, 'Metascore'));
  });

  it('turns the order over on a second click, the game without Metascore still last', async () => {
    await renderPages([RankingPage], library(), ready);
    await sortBy(EN.ranking.columns.metascore);
    await sortBy(EN.ranking.columns.metascore);
    expect(ranking()).toEqual(['6/1 Old Game', '4/2 Diablo', '5/3 Divinity', '2/4 Celeste', '1/5 Hades', '3/6 Silksong']);
    expect(header(EN.ranking.columns.metascore).getAttribute('aria-sort')).toBe('ascending');
  });

  it('leaves the podium in ranking order, and says so', async () => {
    await renderPages([RankingPage], library(), ready);
    await sortBy(EN.ranking.columns.metascore);
    await sortBy(EN.ranking.columns.metascore);
    expect(podium()).toEqual([
      EN.ranking.podium.open(FIRST, 'Hades'),
      EN.ranking.podium.open(SECOND, 'Celeste'),
      EN.ranking.podium.open(THIRD, 'Silksong'),
    ]);
    expect(notice()?.textContent).toContain('your ranking and the podium are unchanged');
    expect(screen.queryByText(EN.ranking.podium.filtered)).toBeNull();
  });

  it('goes back to the ranking from the notice, or from the rank column', async () => {
    await renderPages([RankingPage], library(), ready);
    await sortBy(EN.ranking.columns.title);
    expect(ranking()).toEqual(['2/1 Celeste', '4/2 Diablo', '5/3 Divinity', '1/4 Hades', '6/5 Old Game', '3/6 Silksong']);
    expect(notice()?.textContent).not.toContain('shown last');
    await fireEvent.click(within(notice()!).getByRole('button', { name: EN.ranking.sort.back }));
    expect(ranking()).toEqual(ORDER);
    expect(notice()).toBeNull();
    await sortBy(EN.ranking.columns.main);
    await sortBy(EN.ranking.columns.rank);
    expect(ranking()).toEqual(ORDER);
    expect(notice()).toBeNull();
  });

  it('says whether each game is owned, and sorts the owned games first', async () => {
    await renderPages([RankingPage], library(), ready);
    await sortBy(EN.ranking.columns.owned);
    expect(ranking()).toEqual(['1 Hades', '2 Celeste', '4/3 Diablo', '3/4 Silksong', '5 Divinity', '6 Old Game']);
    const { yes, no } = EN.ranking.ownedValue;
    expect(rows(RANKING).map((cells) => cells[3])).toEqual([yes, yes, yes, no, no, no]);
  });

  it('numbers the rows as shown in #, and keeps the rank of each game', async () => {
    await renderPages([RankingPage], library(), ready);
    await sortBy(EN.ranking.columns.metascore);
    expect(rows(RANKING).map((cells) => [cells[0], cells[2], cells[1]])).toEqual([
      ['1', 'Hades', '1'], ['2', 'Celeste', '2'], ['3', 'Divinity', '5'],
      ['4', 'Diablo', '4'], ['5', 'Old Game', '6'], ['6', 'Silksong', '3'],
    ]);
  });

  it('sorts the filtered view, with both positions unchanged', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.source, 'Steam');
    await sortBy(EN.ranking.columns.metascore);
    await sortBy(EN.ranking.columns.metascore);
    expect(ranking()).toEqual(['4/1 Diablo', '1/2 Hades']);
  });

  it('sorts the finished games too, from either table', async () => {
    const braid = storedGame(21, { title: 'Braid', status: 'abandoned', manualRank: null, metascore: score(94) });
    await renderPages([RankingPage], [...library(), braid], ready);
    await fireEvent.click(screen.getByLabelText(EN.ranking.showFinished));
    await waitFor(() => expect(screen.getByRole('table', { name: EN.ranking.finishedTitle })).toBeTruthy());
    expect(rows(EN.ranking.finishedTitle).map((cells) => cells[0])).toEqual(['Braid', 'Portal']);
    await sortBy(EN.ranking.columns.title, EN.ranking.finishedTitle);
    await sortBy(EN.ranking.columns.title, EN.ranking.finishedTitle);
    expect(rows(EN.ranking.finishedTitle).map((cells) => cells[0])).toEqual(['Portal', 'Braid']);
    expect(ranking()[0]).toBe('3/1 Silksong');
  });

  it('starts again in ranking order after a restart', async () => {
    const { deps } = await renderPages([RankingPage], library(), ready);
    await sortBy(EN.ranking.columns.metascore);
    document.body.innerHTML = '';
    await restartOn([RankingPage], deps, ready);
    expect(ranking()).toEqual(ORDER);
  });
});

describe('Podium', () => {
  const [FIRST, SECOND, THIRD] = EN.ranking.podium.places;

  it('puts the top 3 above the filters, the first in the middle', async () => {
    await renderPages([RankingPage], library(), ready);
    expect(podium()).toEqual([
      EN.ranking.podium.open(FIRST, 'Hades'),
      EN.ranking.podium.open(SECOND, 'Celeste'),
      EN.ranking.podium.open(THIRD, 'Silksong'),
    ]);
    const top = screen.getByRole('region', { name: EN.ranking.podium.label });
    const steps = within(top).getAllByRole('listitem');
    expect(steps.map((step) => step.className.match(/order-\d/)?.[0])).toEqual(['order-2', 'order-1', 'order-3']);
    expect(steps[0]!.textContent).toContain('93');
    expect(within(top).queryByTestId('overall')).toBeNull();
    expect(within(top).queryByText(EN.ranking.podium.filtered)).toBeNull();
    const filtersRegion = screen.getByRole('region', { name: EN.ranking.filters.label });
    expect(top.compareDocumentPosition(filtersRegion) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('follows the filters, with the position of each game in the whole ranking', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.source, 'Steam');
    expect(podium()).toEqual([EN.ranking.podium.open(FIRST, 'Hades'), EN.ranking.podium.open(SECOND, 'Diablo')]);
    const top = within(screen.getByRole('region', { name: EN.ranking.podium.label }));
    expect(top.getAllByTestId('overall').map((overall) => overall.textContent)).toEqual([
      EN.ranking.podium.overall(1),
      EN.ranking.podium.overall(4),
    ]);
    expect(top.getByText(EN.ranking.podium.filtered)).toBeTruthy();
  });

  it('always has three steps, the first in the middle: a missing place says N/A', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.source, 'Steam');
    const top = screen.getByRole('region', { name: EN.ranking.podium.label });
    const steps = within(top).getAllByRole('listitem');
    expect(steps.map((step) => step.className.match(/order-\d/)?.[0])).toEqual(['order-2', 'order-1', 'order-3']);
    expect(within(steps[2]!).queryByRole('button')).toBeNull();
    expect(steps[2]!.textContent).toContain(EN.ranking.podium.vacant);
    expect(steps[2]!.textContent).toContain(THIRD);
  });

  it('keeps the second and third places when a single game is ranked', async () => {
    await renderPages([RankingPage], library(), ready);
    await fireEvent.input(filters().getByLabelText(EN.ranking.filters.search), { target: { value: 'hades' } });
    await waitFor(() => expect(podium()).toEqual([EN.ranking.podium.open(FIRST, 'Hades')]));
    const steps = within(screen.getByRole('region', { name: EN.ranking.podium.label })).getAllByRole('listitem');
    expect(steps).toHaveLength(3);
    expect(steps.slice(1).map((step) => step.textContent?.includes(EN.ranking.podium.vacant))).toEqual([true, true]);
  });

  it('is not shown when no game matches, nor when there is nothing to rank', async () => {
    await renderPages([RankingPage], library(), ready);
    await tick(EN.fields.platform, 'Switch');
    await tick(EN.fields.genres, 'RPG');
    expect(podium()).toEqual([]);
    document.body.innerHTML = '';
    await renderPages([RankingPage], [], () => screen.getByText(EN.ranking.empty));
    expect(podium()).toEqual([]);
  });

  it('follows a move in the lists at once', async () => {
    await renderPages([ListsPage, RankingPage], library(), ready);
    dragInList(EN.gameLists.owned, 2, 0);
    await waitFor(() =>
      expect(podium()).toEqual([
        EN.ranking.podium.open(FIRST, 'Diablo'),
        EN.ranking.podium.open(SECOND, 'Hades'),
        EN.ranking.podium.open(THIRD, 'Silksong'),
      ])
    );
  });

  it('opens the sheet of a game', async () => {
    await renderPages([RankingPage], library(), ready);
    await fireEvent.click(screen.getByRole('button', { name: EN.ranking.podium.open(SECOND, 'Celeste') }));
    expect(screen.getByRole('dialog', { name: 'Celeste' })).toBeTruthy();
  });
});

describe('Images and fields to complete (phase 10)', () => {
  const HADES_COVER = 'https://images.igdb.com/hades.jpg';
  const CELESTE_BANNER = 'https://media.rawg.io/celeste.jpg';

  /** Hades has both images, Celeste a banner only and no platform yet, Silksong no image */
  function withImages() {
    return library().map((game) => {
      if (game.title === 'Hades') return { ...game, coverUrl: HADES_COVER, bannerUrl: 'https://media.rawg.io/hades.jpg' };
      if (game.title === 'Celeste') return { ...game, bannerUrl: CELESTE_BANNER, platformId: null };
      return game;
    });
  }

  it('shows on the podium the cover of each game, or else its banner, or else its initial', async () => {
    await renderPages([RankingPage], withImages(), ready);
    const top = within(screen.getByRole('region', { name: EN.ranking.podium.label }));
    expect(top.getAllByRole('img').map((image) => image.getAttribute('src'))).toEqual([HADES_COVER, CELESTE_BANNER, null]);
  });

  it('marks a missing platform or source on the podium, and nowhere in the table', async () => {
    await renderPages([RankingPage], withImages(), ready);
    const [FIRST, SECOND] = EN.ranking.podium.places;
    const celeste = screen.getByRole('button', { name: EN.ranking.podium.open(SECOND, 'Celeste') });
    expect(celeste.textContent).toContain(EN.lists.missing.platform);
    expect(celeste.textContent).toContain(EN.lists.missing.source);
    const hades = screen.getByRole('button', { name: EN.ranking.podium.open(FIRST, 'Hades') });
    expect(hades.textContent).not.toContain(EN.lists.missing.platform);
    expect(rows(RANKING).flat().join(' ')).not.toContain(EN.lists.missing.platform);
  });

  it('finds the games without platform with « No platform »', async () => {
    await renderPages([RankingPage], withImages(), ready);
    await tick(EN.fields.platform, EN.ranking.filters.noPlatform);
    expect(ranking()).toEqual(['2/1 Celeste']);
  });
});
