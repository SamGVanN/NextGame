/*
 * Metadata search: the exact title used at once, a choice otherwise, nothing found said, a
 * failure shown
 */

import { describe, it, expect, vi } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { EN } from '../../../presentation/i18n/en';
import { createMetadataSearch } from '../../../presentation/stores/metadataSearch.svelte';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { startTestApplication } from '../startedApp';
import { candidate } from '../pages/pageTest';

function setup() {
  const started = startTestApplication();
  const notifications = createNotifications({ logger: started.logger, t: EN });
  const search = createMetadataSearch({ useCases: started.app.useCases, notifications, t: EN });
  return { ...started, notifications, search };
}

describe('metadata search', () => {
  it('uses at once the only result with exactly the typed title', async () => {
    const { search, deps } = setup();
    deps.rawg.willAnswer([candidate(1, 'Hades'), candidate(2, 'Hades II')]);
    const use = vi.fn();
    await search.search('rawg', 'hades', use);
    expect(use).toHaveBeenCalledWith(expect.objectContaining({ externalId: 1 }));
    expect(search.pending).toBeNull();
    expect(search.searching).toBeNull();
  });

  it('waits for the user to choose when the title does not designate one game', async () => {
    const { search, deps } = setup();
    deps.igdb.willAnswer([candidate(1, 'DOOM', { provider: 'igdb' }), candidate(2, 'DOOM', { provider: 'igdb' })]);
    const use = vi.fn();
    await search.search('igdb', ' Doom ', use);
    expect(use).not.toHaveBeenCalled();
    expect(search.pending).toMatchObject({ provider: 'igdb', title: 'Doom' });
    expect(search.pending?.candidates).toHaveLength(2);
    await search.choose(search.pending!.candidates[1]!);
    expect(use).toHaveBeenCalledWith(expect.objectContaining({ externalId: 2 }));
    expect(search.pending).toBeNull();
  });

  it('uses nothing when the user chooses none', async () => {
    const { search, deps } = setup();
    deps.rawg.willAnswer([candidate(1, 'DOOM'), candidate(2, 'DOOM')]);
    const use = vi.fn();
    await search.search('rawg', 'Doom', use);
    search.cancel();
    expect(search.pending).toBeNull();
    await search.choose(candidate(1, 'DOOM'));
    expect(use).not.toHaveBeenCalled();
  });

  it('says when nothing is found', async () => {
    const { search, notifications } = setup();
    const use = vi.fn();
    await search.search('rawg', ' qxzv ', use);
    expect(use).not.toHaveBeenCalled();
    expect(notifications.toasts[0]).toMatchObject({ tone: 'info', message: EN.metadata.noResult('RAWG', 'qxzv') });
  });

  it('shows a failure, with what to do', async () => {
    const { search, deps, notifications } = setup();
    deps.rawg.failNext(new ProviderError('rawg', 'network_error', 'RAWG could not be reached'));
    await search.search('rawg', 'Hades', vi.fn());
    expect(notifications.toasts[0]).toMatchObject({ tone: 'error', action: EN.errors.provider.network_error('RAWG').action });
    expect(search.searching).toBeNull();
  });

  it('tells which API is being searched', async () => {
    const { search } = setup();
    const running = search.search('igdb', 'Hades', vi.fn());
    expect(search.searching).toBe('igdb');
    await running;
    expect(search.searching).toBeNull();
  });
});
