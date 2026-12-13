/*
 * Options
 * The choices of the drop-down lists of the interface: entries of a reference list, or the codes
 * of a fixed enumeration with their labels from the dictionary.
 */

import type { ReferenceItem } from '../../domain/entities/ReferenceItem';
import type { Dictionary } from '../i18n/Dictionary';

/**
 * A choice of a drop-down list
 * @interface
 */
interface Option {
  value: string;
  label: string;
}

/**
 * The entries of a reference list as choices; an archived entry says so
 * @param items Entries, in display order
 * @param t The dictionary of the interface
 */
function referenceOptions(items: readonly ReferenceItem[], t: Dictionary): Option[] {
  return items.map((item) => ({ value: item.id, label: item.archived ? t.common.archived(item.label) : item.label }));
}

/**
 * The codes of an enumeration as choices
 * @param codes The codes, in display order
 * @param labels Their labels, from the dictionary
 */
function enumOptions<Code extends string>(codes: readonly Code[], labels: Readonly<Record<Code, string>>): Option[] {
  return codes.map((code) => ({ value: code, label: labels[code] }));
}

/**
 * The entries a filter offers: the active ones, plus the archived ones a game still uses, to find
 * those games
 * @param items Every entry of the list, archived ones included
 * @param usedIds The entries the games use
 */
function filterEntries(items: readonly ReferenceItem[], usedIds: ReadonlySet<string>): ReferenceItem[] {
  return items.filter((item) => !item.archived || usedIds.has(item.id));
}

export { enumOptions, filterEntries, referenceOptions };
export type { Option };
