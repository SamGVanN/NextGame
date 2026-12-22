/*
 * Ranking sort store: the column of the ranking table for the session, applied by sortRanking
 */

import { describe, it, expect } from 'vitest';
import { createRankingSortStore } from '../../../presentation/stores/rankingSort.svelte';
import { collection } from '../../application/testDependencies';
import { startTestApplication } from '../startedApp';

function setup() {
  const { app } = startTestApplication(collection());
  return { useCases: app.useCases, sort: createRankingSortStore({ useCases: app.useCases }) };
}

describe('ranking sort store', () => {
  it('starts in ranking order', () => {
    const { sort } = setup();
    expect(sort.current).toEqual({ key: 'position', direction: 'asc' });
    expect(sort.isRankingOrder).toBe(true);
  });

  it('starts a new column in its natural direction, and turns it over on a second click', () => {
    const { sort } = setup();
    sort.toggle('metascore');
    expect(sort.current).toEqual({ key: 'metascore', direction: 'desc' });
    expect(sort.isRankingOrder).toBe(false);
    sort.toggle('metascore');
    expect(sort.current).toEqual({ key: 'metascore', direction: 'asc' });
    sort.toggle('title');
    expect(sort.current).toEqual({ key: 'title', direction: 'asc' });
    sort.toggle('title');
    expect(sort.current).toEqual({ key: 'title', direction: 'desc' });
  });

  it('goes back to the ranking order from the position column, every time', () => {
    const { sort } = setup();
    sort.toggle('metascore');
    sort.toggle('position');
    expect(sort.isRankingOrder).toBe(true);
    sort.toggle('position');
    expect(sort.isRankingOrder).toBe(true);
  });

  it('resets to the ranking order', () => {
    const { sort } = setup();
    sort.toggle('hltbMain');
    sort.reset();
    expect(sort.isRankingOrder).toBe(true);
  });

  it('sorts a view with sortRanking, and counts the games without the value', async () => {
    const { sort, useCases } = setup();
    const view = useCases.filterGames(await useCases.getRanking({ showFinished: false }), {});
    sort.toggle('title');
    sort.toggle('title');
    const titles = sort.apply(view).ranked.map((entry) => entry.game.title);
    expect(titles).toEqual([...titles].sort((a, b) => b.localeCompare(a)));
    expect(sort.missing(view)).toBe(0);
    sort.toggle('metascore');
    expect(sort.missing(view)).toBe(view.ranked.filter((entry) => entry.game.metascore === null).length);
  });
});
