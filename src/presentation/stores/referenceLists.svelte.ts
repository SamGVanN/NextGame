/*
 * Reference lists
 * Platforms, sources and genres, archived entries included: a game may still use one.
 */

import type { UseCases } from '../../application/createUseCases';
import { REFERENCE_LIST_NAMES, type ReferenceListName } from '../../application/dependencies';
import type { ReferenceItem } from '../../domain/entities/ReferenceItem';
import type { Notifications } from './notifications.svelte';

/**
 * Dependencies of the reference lists store
 * @interface
 */
interface ReferenceListsDeps {
  useCases: Pick<UseCases, 'listReferenceItems'>;
  notifications: Notifications;
}

/** The entries of each list, by display order */
type ReferenceEntries = Readonly<Record<ReferenceListName, readonly ReferenceItem[]>>;

const EMPTY: ReferenceEntries = { platforms: [], sources: [], genres: [] };

/**
 * Builds the reference lists store
 * @param deps Use cases and notifications
 */
function createReferenceListsStore(deps: ReferenceListsDeps) {
  let entries = $state.raw<ReferenceEntries>(EMPTY);

  /**
   * Reads the three lists again
   * @returns False if the read failed (the error is shown)
   */
  async function refresh(): Promise<boolean> {
    const read = await deps.notifications.attempt(() =>
      Promise.all(REFERENCE_LIST_NAMES.map((list) => deps.useCases.listReferenceItems({ list, includeArchived: true })))
    );
    if (read.ok) {
      const [platforms, sources, genres] = read.value;
      entries = { platforms, sources, genres };
    }
    return read.ok;
  }

  return {
    /** Every entry of each list, archived ones included */
    get entries(): ReferenceEntries {
      return entries;
    },
    refresh,
    /**
     * The label of an entry, or null if the list does not have it
     * @param list The list
     * @param id The entry
     */
    label(list: ReferenceListName, id: string): string | null {
      return entries[list].find((item) => item.id === id)?.label ?? null;
    },
    /**
     * The entries a game may pick: the active ones, plus the archived ones it already uses
     * (domain-model.md, "Archiver")
     * @param list The list
     * @param usedIds Entries the game uses now
     */
    choices(list: ReferenceListName, usedIds: readonly string[] = []): readonly ReferenceItem[] {
      return entries[list].filter((item) => !item.archived || usedIds.includes(item.id));
    },
  };
}

type ReferenceListsStore = ReturnType<typeof createReferenceListsStore>;

export { createReferenceListsStore };
export type { ReferenceEntries, ReferenceListsStore };
