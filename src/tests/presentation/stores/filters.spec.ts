/*
 * Filters store: the criteria of the ranking view, applied by the filterGames use case
 */

import { describe, it, expect } from 'vitest';
import { createFiltersStore } from '../../../presentation/stores/filters.svelte';
import { collection } from '../../application/testDependencies';
import { startTestApplication } from '../startedApp';

function setup() {
  const { app } = startTestApplication(collection());
  return { useCases: app.useCases, filters: createFiltersStore({ useCases: app.useCases }) };
}

describe('filters store', () => {
  it('starts without criteria', () => {
    const { filters } = setup();
    expect(filters.criteria).toEqual({});
    expect(filters.isActive).toBe(false);
  });

  it.each([
    ['an empty list', { statuses: [] }],
    ['an empty title', { title: '   ' }],
    ['a null bound', { metascoreMin: null }],
    ['an undefined criterion', { title: undefined }],
    ['the owned games box unticked', { ownedOnly: false }],
  ])('is not active with %s', (_name, patch) => {
    const { filters } = setup();
    filters.set(patch);
    expect(filters.isActive).toBe(false);
  });

  it.each([
    ['a status', { statuses: ['todo' as const] }],
    ['a title', { title: 'zel' }],
    ['a bound', { metascoreMin: 0 }],
    ['the "no source" choice', { sourceIds: [null] }],
    ['the owned games box ticked', { ownedOnly: true }],
  ])('is active with %s', (_name, patch) => {
    const { filters } = setup();
    filters.set(patch);
    expect(filters.isActive).toBe(true);
  });

  it('changes some criteria, keeps the others, and resets them all', () => {
    const { filters } = setup();
    filters.set({ title: 'game', statuses: ['todo'] });
    filters.set({ title: 'other' });
    expect(filters.criteria).toEqual({ title: 'other', statuses: ['todo'] });
    filters.reset();
    expect(filters.criteria).toEqual({});
  });

  it('applies the criteria with filterGames: ranking order and positions kept', async () => {
    const { filters, useCases } = setup();
    const ranking = await useCases.getRanking({ showFinished: false });
    filters.set({ title: 'game 1' });
    const filtered = filters.apply(ranking);
    expect(filtered.ranked.map((entry, index) => [entry.game.title, entry.position, index + 1])).toEqual([
      ['Game 1', 1, 1],
      ['Game 11', 3, 2],
      ['Game 12', 5, 3],
    ]);
  });
});
