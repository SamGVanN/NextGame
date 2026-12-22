/*
 * AppRoot: starts the application, shows why it cannot, or the application itself with its
 * navigation and toasts. A failure of a use case run from a page appears in a toast.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import { EN } from '../../../presentation/i18n/en';
import { collection, testId } from '../../application/testDependencies';
import { startTestApplication } from '../startedApp';
import AppRootHarness from './AppRootHarness.test.svelte';

const GAME_3 = testId(3);

describe('AppRoot', () => {
  it('tells how to start the application in a plain browser, without trying to start it', async () => {
    const start = vi.fn();
    render(AppRootHarness, { props: { start, isDesktop: false, gameId: GAME_3 } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(EN.app.outsideDesktop.message);
    expect(alert.textContent).toContain(EN.app.outsideDesktop.action);
    expect(start).not.toHaveBeenCalled();
  });

  it('shows the loading while the application starts', () => {
    render(AppRootHarness, { props: { start: () => new Promise(() => {}), isDesktop: true, gameId: GAME_3 } });
    expect(screen.getByRole('status').textContent).toBe(EN.app.loading);
  });

  it('shows why the application cannot start, with what to do and the cause', async () => {
    const start = () => Promise.reject(new Error('error returned from database: unable to open database file'));
    render(AppRootHarness, { props: { start, isDesktop: true, gameId: GAME_3 } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(EN.app.startupFailed.message);
    expect(alert.textContent).toContain(EN.app.startupFailed.action);
    expect(alert.textContent).toContain('unable to open database file');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('shows the cause of a start that rejects with something else than an Error', async () => {
    render(AppRootHarness, { props: { start: () => Promise.reject('plugin missing'), isDesktop: true, gameId: GAME_3 } });
    expect((await screen.findByRole('alert')).textContent).toContain('plugin missing');
  });

  it('once started, shows the navigation, loads the library and gives it to the pages', async () => {
    const { app } = startTestApplication(collection());
    render(AppRootHarness, { props: { start: async () => app, isDesktop: true, gameId: GAME_3 } });
    const nav = await screen.findByRole('navigation', { name: EN.nav.label });
    expect(nav.textContent).toContain(EN.nav.lists);
    await waitFor(() => expect(screen.getByTestId('owned').textContent).toBe('Game 1,Game 2,Game 3'));
    expect(screen.getByTestId('platforms').textContent).toBe('3');
    expect(screen.getByRole('link', { name: EN.nav.ranking }).getAttribute('aria-current')).toBe('page');
  });

  it('looks for a newer version at the start when the user asked for it, and leads to Settings', async () => {
    const started = startTestApplication(collection());
    await started.deps.updatePreferences.save({ checkAtStartup: true });
    started.deps.updater.offer('0.4.0');
    render(AppRootHarness, { props: { start: async () => started.app, isDesktop: true, gameId: GAME_3 } });
    const notice = await screen.findByText(EN.settings.updates.foundAtStartup('0.4.0'));
    expect(notice.closest('[role="status"]')).not.toBeNull();
    expect(screen.getByRole('link', { name: EN.settings.updates.openSettings }).getAttribute('href')).toBe('/settings');
    await waitFor(() => expect(screen.getByTestId('owned').textContent).toBe('Game 1,Game 2,Game 3'));
  });

  it('shows the library without waiting for the search, even one that does not answer', async () => {
    const started = startTestApplication(collection());
    await started.deps.updatePreferences.save({ checkAtStartup: true });
    started.deps.updater.hold = new Promise(() => {});
    render(AppRootHarness, { props: { start: async () => started.app, isDesktop: true, gameId: GAME_3 } });
    await waitFor(() => expect(screen.getByTestId('owned').textContent).toBe('Game 1,Game 2,Game 3'));
    expect(started.deps.updater.events).toEqual(['check']);
  });

  it('does not look for a newer version at the start by default', async () => {
    const started = startTestApplication(collection());
    render(AppRootHarness, { props: { start: async () => started.app, isDesktop: true, gameId: GAME_3 } });
    await waitFor(() => expect(screen.getByTestId('owned').textContent).toBe('Game 1,Game 2,Game 3'));
    expect(started.deps.updater.events).toEqual([]);
  });

  it('runs a use case from a page and shows the new state', async () => {
    const { app } = startTestApplication(collection());
    render(AppRootHarness, { props: { start: async () => app, isDesktop: true, gameId: GAME_3 } });
    await fireEvent.click(await screen.findByRole('button', { name: 'Move first' }));
    await waitFor(() => expect(screen.getByTestId('owned').textContent).toBe('Game 3,Game 1,Game 2'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a simulated failure of a use case in a toast, with what to do and the cause', async () => {
    const { app, deps, logger } = startTestApplication(collection());
    render(AppRootHarness, { props: { start: async () => app, isDesktop: true, gameId: GAME_3 } });
    await waitFor(() => expect(screen.getByTestId('owned').textContent).toBe('Game 1,Game 2,Game 3'));
    deps.games.failNext('saveAll', new Error('Simulated saveAll failure'));
    await fireEvent.click(screen.getByRole('button', { name: 'Move first' }));
    const toasts = screen.getByRole('region', { name: EN.common.notifications });
    const alert = await waitFor(() => {
      const found = toasts.querySelector('[role="alert"]');
      expect(found).not.toBeNull();
      return found!;
    });
    expect(alert.textContent).toContain(EN.errors.unexpected.message);
    expect(alert.textContent).toContain(EN.errors.unexpected.action);
    expect(alert.textContent).toContain('Simulated saveAll failure');
    expect(logger.entries).toEqual([{ level: 'error', message: 'Error shown to the user: Simulated saveAll failure' }]);
    // Nothing changed: once the lists are read again, the screen says so (the move showed at once)
    await waitFor(() => expect(screen.getByTestId('owned').textContent).toBe('Game 1,Game 2,Game 3'));
  });

  it('shows an input refused by a use case in a toast', async () => {
    const { app } = startTestApplication(collection());
    render(AppRootHarness, { props: { start: async () => app, isDesktop: true, gameId: GAME_3 } });
    await fireEvent.click(await screen.findByRole('button', { name: 'Move to rank 0' }));
    const toasts = screen.getByRole('region', { name: EN.common.notifications });
    await waitFor(() => expect(toasts.textContent).toContain(EN.errors.validation.message));
    expect(toasts.textContent).toContain(EN.errors.validation.action);
  });
});
