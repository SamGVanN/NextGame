/*
 * Test helper for the page specs: renders pages on a started application, and reads what the
 * user sees. Not a spec file.
 */

import { render, screen, waitFor, within } from '@testing-library/svelte';
import Sortable from 'sortablejs';
import type { Component } from 'svelte';
import { createUseCases } from '../../../application/createUseCases';
import type { Game } from '../../../domain/entities/Game';
import type { MetadataCandidate } from '../../../domain/types/MetadataCandidate';
import { createMetascore } from '../../../domain/value-objects/Metascore';
import type { TestDependencies } from '../../application/testDependencies';
import { startTestApplication, startedOn, type TestApplication } from '../startedApp';
import PageHarness from './PageHarness.test.svelte';

/** Throws until the page shows the library: what waitFor() retries */
type Ready = () => unknown;

/**
 * Renders pages on a new application, and waits for the first read
 * @param pages The pages, one under the other
 * @param games Games already stored
 * @param ready Throws until the library is shown
 */
async function renderPages(pages: Component[], games: readonly Game[], ready: Ready): Promise<TestApplication> {
  return renderStarted(pages, startTestApplication(games), ready);
}

/**
 * Renders pages on an application already started, whose storage a test may have filled first
 * @param pages The pages, one under the other
 * @param started The application, from startTestApplication()
 * @param ready Throws until the library is shown
 */
async function renderStarted(pages: Component[], started: TestApplication, ready: Ready): Promise<TestApplication> {
  render(PageHarness, { props: { app: started.app, pages } });
  await waitFor(ready);
  return started;
}

/**
 * Renders pages on a new application over the same storage: what a restart of NextGame does
 * @param pages The pages
 * @param deps The storage of a previous application
 * @param ready Throws until the library is shown
 */
async function restartOn(pages: Component[], deps: TestDependencies, ready: Ready): Promise<void> {
  render(PageHarness, { props: { app: startedOn(createUseCases(deps)).app, pages } });
  await waitFor(ready);
}

/**
 * The titles of the cards of a list, in order (each card opens its game; a wish-list card also
 * has "Got it")
 * @param name The name of the list (Owned, Wish list)
 */
function cardTitles(name: string): string[] {
  const list = screen.getByRole('list', { name });
  return within(list)
    .queryAllByRole('button', { name: /^Open / })
    .map((card) => card.getAttribute('aria-label')?.replace(/^Open /, '') ?? '');
}

/**
 * Plays a drag and drop in a list as SortableJS does: start, the element moved, end
 * @param name The name of the list
 * @param oldIndex Position of the dragged game, from 0
 * @param newIndex Where it is dropped, from 0
 */
function dragInList(name: string, oldIndex: number, newIndex: number): void {
  const node = screen.getByRole('list', { name });
  const instance = Sortable.get(node);
  const item = node.children[oldIndex];
  if (instance === undefined || !(item instanceof HTMLElement)) throw new Error(`Cannot drag in ${name}`);
  const event = { item, oldIndex, newIndex } as unknown as Sortable.SortableEvent;
  instance.options.onStart?.(event);
  const target = node.children[newIndex];
  item.remove();
  node.insertBefore(item, newIndex > oldIndex ? (target?.nextSibling ?? null) : (target ?? null));
  instance.options.onEnd?.(event);
}

/**
 * A RAWG search result
 * @param externalId Its RAWG id
 * @param title Its title
 * @param overrides Other values
 */
function candidate(externalId: number, title: string, overrides: Partial<MetadataCandidate> = {}): MetadataCandidate {
  return {
    provider: 'rawg',
    externalId,
    title,
    metascore: createMetascore(87),
    coverUrl: null,
    bannerUrl: `https://media.rawg.io/${externalId}.jpg`,
    releaseDate: '2017-02-24',
    releaseState: null,
    platformNames: ['PC', 'Nintendo Switch'],
    ...overrides,
  };
}

export { candidate, cardTitles, dragInList, renderPages, renderStarted, restartOn };
