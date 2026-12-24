/*
 * Test helper: open a MultiSelect and tick its choices. Its choices exist only while it is open.
 * Not a spec file.
 */

import { fireEvent, within } from '@testing-library/svelte';

/**
 * Opens a MultiSelect, if it is not open yet
 * @param group The fieldset of the MultiSelect, found by its label
 * @returns The same fieldset, its choices now shown
 */
async function openChoices(group: HTMLElement): Promise<HTMLElement> {
  const toggle = within(group).getByRole('button');
  if (toggle.getAttribute('aria-expanded') !== 'true') await fireEvent.click(toggle);
  return group;
}

/**
 * Opens a MultiSelect and ticks, or unticks, one of its choices
 * @param group The fieldset of the MultiSelect, found by its label
 * @param option The label of the choice
 */
async function toggleChoice(group: HTMLElement, option: string): Promise<void> {
  await openChoices(group);
  await fireEvent.click(within(group).getByLabelText(option));
}

/**
 * The labels of the choices a MultiSelect offers, in order
 * @param group The fieldset of the MultiSelect, found by its label
 */
async function choiceLabels(group: HTMLElement): Promise<string[]> {
  await openChoices(group);
  return within(group)
    .getAllByRole('checkbox')
    .map((box) => box.closest('label')?.textContent?.trim() ?? '');
}

export { choiceLabels, openChoices, toggleChoice };
