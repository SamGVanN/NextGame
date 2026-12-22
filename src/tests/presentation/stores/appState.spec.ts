/*
 * Application state: the stores are built on the started application and reach the pages through
 * the context; a page outside the application shell is a programming error, said plainly.
 */

import { render } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import { EN } from '../../../presentation/i18n/en';
import { createAppState } from '../../../presentation/stores/appState.svelte';
import { collection, testId } from '../../application/testDependencies';
import ActionProbe from '../components/ActionProbe.test.svelte';
import { startTestApplication } from '../startedApp';

describe('application state', () => {
  it('builds the stores on the use cases of the started application', async () => {
    const { app } = startTestApplication(collection());
    const state = createAppState(app, EN);
    expect(state.useCases).toBe(app.useCases);
    await state.games.refresh();
    expect(state.games.lists?.owned.ranked).toHaveLength(3);
    expect(state.notifications.toasts).toEqual([]);
    expect(state.filters.isActive).toBe(false);
    expect(state.rankingSort.isRankingOrder).toBe(true);
  });

  it('refuses to give the state to a component outside the application shell', () => {
    expect(() => render(ActionProbe, { props: { gameId: testId(1) } })).toThrow(
      'getAppState() called outside the application shell'
    );
  });
});
