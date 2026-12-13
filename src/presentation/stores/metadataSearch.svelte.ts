/*
 * Metadata search
 * Searches a title on RAWG or IGDB and hands over the result to use. The code takes a result on
 * its own only when the use case found the one with exactly the typed title (match); otherwise the
 * candidates wait for the user to choose one (CandidatePicker). A search that finds nothing says so.
 */

import type { UseCases } from '../../application/createUseCases';
import type { MetadataProviderId } from '../../domain/types/GameMetadata';
import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
import type { Dictionary } from '../i18n/Dictionary';
import type { Notifications } from './notifications.svelte';

/**
 * Dependencies of the search
 * @interface
 */
interface MetadataSearchDeps {
  useCases: Pick<UseCases, 'searchMetadata' | 'searchIgdbMetadata'>;
  notifications: Notifications;
  t: Dictionary;
}

/**
 * Candidates waiting for the user to choose
 * @interface
 */
interface PendingChoice {
  provider: MetadataProviderId;
  /** The title searched */
  title: string;
  candidates: readonly MetadataCandidate[];
}

/** What to do with the result the search or the user picked */
type UseResult = (candidate: MetadataCandidate) => void | Promise<void>;

/**
 * Builds a metadata search
 * @param deps Use cases, notifications and dictionary
 */
function createMetadataSearch(deps: MetadataSearchDeps) {
  const { useCases, notifications, t } = deps;
  let searching = $state<MetadataProviderId | null>(null);
  let pending = $state.raw<PendingChoice | null>(null);
  let useResult: UseResult | null = null;

  return {
    /** The API being searched, null when no search runs */
    get searching(): MetadataProviderId | null {
      return searching;
    },
    /** Candidates waiting for a choice, null when there is nothing to choose */
    get pending(): PendingChoice | null {
      return pending;
    },
    /**
     * Searches a title. A failure is shown by the notifications.
     * @param provider rawg to find and add games, igdb to complete one
     * @param title The title to search
     * @param use Receives the result to use: at once if the title designates one game, after the
     *   user's choice otherwise
     */
    async search(provider: MetadataProviderId, title: string, use: UseResult): Promise<void> {
      searching = provider;
      const search = provider === 'rawg' ? useCases.searchMetadata : useCases.searchIgdbMetadata;
      const found = await notifications.attempt(() => search({ title }));
      searching = null;
      if (!found.ok) return;
      const { candidates, match } = found.value;
      if (match !== null) {
        await use(match);
      } else if (candidates.length === 0) {
        notifications.info(t.metadata.noResult(t.providers[provider], title.trim()));
      } else {
        useResult = use;
        pending = { provider, title: title.trim(), candidates };
      }
    },
    /**
     * The user chose a candidate
     * @param candidate One of the pending candidates
     */
    async choose(candidate: MetadataCandidate): Promise<void> {
      const use = useResult;
      pending = null;
      useResult = null;
      await use?.(candidate);
    },
    /** The user chose none */
    cancel(): void {
      pending = null;
      useResult = null;
    },
  };
}

type MetadataSearch = ReturnType<typeof createMetadataSearch>;

export { createMetadataSearch };
export type { MetadataSearch, PendingChoice };
