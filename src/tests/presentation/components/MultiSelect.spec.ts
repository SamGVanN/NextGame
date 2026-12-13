/*
 * MultiSelect: several choices, summarised, kept in the order of the options
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import MultiSelect from '../../../presentation/components/MultiSelect.svelte';
import { EN } from '../../../presentation/i18n/en';
import SelectHarness from './SelectHarness.test.svelte';

const MODES = [
  { value: 'solo', label: 'Solo' },
  { value: 'coop', label: 'Co-op' },
  { value: 'pvp', label: 'PvP' },
];

describe('MultiSelect', () => {
  it('is labelled and summarises an empty selection', () => {
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
    expect(screen.getByRole('group', { name: 'Modes' })).toBeTruthy();
    expect(screen.getByText(EN.common.noSelection)).toBeTruthy();
  });

  it('ticks the selected options and counts them', () => {
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: ['coop', 'pvp'] } });
    expect(screen.getByText(EN.common.selected(2))).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Co-op').checked).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>('Solo').checked).toBe(false);
  });

  it('gives the new selection in the order of the options', async () => {
    const onchange = vi.fn();
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: ['pvp'], onchange } });
    await fireEvent.click(screen.getByLabelText('Solo'));
    expect(onchange).toHaveBeenLastCalledWith(['solo', 'pvp']);
  });

  it('updates the bound values when ticking and unticking', async () => {
    render(SelectHarness);
    await fireEvent.click(screen.getByLabelText('PvP'));
    await fireEvent.click(screen.getByLabelText('Solo'));
    expect(screen.getByTestId('values').textContent).toBe('solo,pvp');
    expect(screen.getByText(EN.common.selected(2))).toBeTruthy();
    await fireEvent.click(screen.getByLabelText('PvP'));
    expect(screen.getByTestId('values').textContent).toBe('solo');
    expect(screen.getByText(EN.common.selected(1))).toBeTruthy();
  });

  it('can be disabled', () => {
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [], disabled: true } });
    expect(screen.getByRole<HTMLFieldSetElement>('group', { name: 'Modes' }).disabled).toBe(true);
  });
});
