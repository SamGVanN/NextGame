/*
 * Reference lists
 * Platforms, sources and genres, archived entries included: a game may still use one. The
 * actions of the settings page: add, rename, archive, unarchive, reorder; never delete.
 */

import type { UseCases } from '../../application/createUseCases';
import { REFERENCE_LIST_NAMES, type ReferenceListName } from '../../application/dependencies';
import type { ReferenceItem } from '../../domain/entities/ReferenceItem';
import type { Dictionary, ErrorText } from '../i18n/Dictionary';
import type { Attempt, Notifications } from './notifications.svelte';

type ReferenceUseCases = Pick<
  UseCases,
  | 'listReferenceItems'
  | 'addReferenceItem'
  | 'renameReferenceItem'
  | 'archiveReferenceItem'
  | 'unarchiveReferenceItem'
  | 'reorderReferenceItems'
>;

/**
 * Dependencies of the reference lists store
 * @interface
 */
interface ReferenceListsDeps {
  useCases: ReferenceUseCases;
  notifications: Notifications;
  t: Dictionary;
}

/** The entries of each list, by display order */
type ReferenceEntries = Readonly<Record<ReferenceListName, readonly ReferenceItem[]>>;

const EMPTY: ReferenceEntries = { platforms: [], sources: [], genres: [] };

/**
 * Builds the reference lists store
 * @param deps Use cases, notifications and dictionary
 */
function createReferenceListsStore(deps: ReferenceListsDeps) {
  const { useCases, notifications, t } = deps;
  let entries = $state.raw<ReferenceEntries>(EMPTY);

  /**
   * Reads the three lists again
   * @returns False if the read failed (the error is shown)
   */
  async function refresh(): Promise<boolean> {
    const read = await notifications.attempt(() =>
      Promise.all(REFERENCE_LIST_NAMES.map((list) => useCases.listReferenceItems({ list, includeArchived: true })))
    );
    if (read.ok) {
      const [platforms, sources, genres] = read.value;
      entries = { platforms, sources, genres };
    }
    return read.ok;
  }

  /**
   * Runs a use case that changes a list, then reads the lists again, even after a failure: the
   * sheets and the filters read this store, so they show the change at once
   * @param action The use case call
   * @param refusal What to say if it refuses the label typed by the user
   */
  async function change<T>(action: () => Promise<T>, refusal?: ErrorText): Promise<Attempt<T>> {
    const outcome = await notifications.attempt(action, refusal);
    await refresh();
    return outcome;
  }

  /**
   * The entries of a list, active or archived
   * @param list The list
   * @param archived True for the archived entries
   */
  function entriesOf(list: ReferenceListName, archived: boolean): readonly ReferenceItem[] {
    return entries[list].filter((item) => item.archived === archived);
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
    /** The entries offered for a new choice, by display order */
    active: (list: ReferenceListName) => entriesOf(list, false),
    /** The archived entries, by display order */
    archived: (list: ReferenceListName) => entriesOf(list, true),
    /** Adds an entry at the end of a list; an empty or taken label is refused with what to do */
    add: (list: ReferenceListName, label: string) =>
      change(() => useCases.addReferenceItem({ list, label }), t.values.nameRefused),
    /** Renames an entry: every game that uses it shows the new label */
    rename: (list: ReferenceListName, id: string, label: string) =>
      change(() => useCases.renameReferenceItem({ list, id, label }), t.values.nameRefused),
    /** Archives an entry: no longer offered, kept by the games that use it */
    archive: (list: ReferenceListName, id: string) => change(() => useCases.archiveReferenceItem({ list, id })),
    /** Offers an archived entry again */
    unarchive: (list: ReferenceListName, id: string) => change(() => useCases.unarchiveReferenceItem({ list, id })),
    /**
     * Moves an active entry; the archived ones keep their order, after the active ones
     * @param list The list
     * @param id The entry moved
     * @param newIndex Its new position among the active entries, from 0
     */
    move(list: ReferenceListName, id: string, newIndex: number): Promise<Attempt<ReferenceItem[]>> {
      const activeIds = entriesOf(list, false)
        .map((item) => item.id)
        .filter((other) => other !== id);
      activeIds.splice(newIndex, 0, id);
      const orderedIds = [...activeIds, ...entriesOf(list, true).map((item) => item.id)];
      // The new order shows at once, so that a dropped value does not jump back while it is saved
      const position = (item: ReferenceItem) => orderedIds.indexOf(item.id);
      entries = { ...entries, [list]: [...entries[list]].sort((left, right) => position(left) - position(right)) };
      return change(() => useCases.reorderReferenceItems({ list, orderedIds }));
    },
  };
}

type ReferenceListsStore = ReturnType<typeof createReferenceListsStore>;

export { createReferenceListsStore };
export type { ReferenceEntries, ReferenceListsStore };
