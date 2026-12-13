/*
 * Select: a labelled list with one choice, "no choice" offered only when allowed
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import Select from '../../../presentation/components/Select.svelte';
import SelectHarness from './SelectHarness.test.svelte';

const OPTIONS = [
  { value: 'pc', label: 'PC' },
  { value: 'switch', label: 'Switch' },
];

function optionLabels(select: HTMLSelectElement): string[] {
  return [...select.options].map((option) => option.text);
}

describe('Select', () => {
  it('is labelled and shows the current choice', () => {
    render(Select, { props: { label: 'Platform', options: OPTIONS, value: 'switch' } });
    const select = screen.getByLabelText<HTMLSelectElement>('Platform');
    expect(select.value).toBe('switch');
    expect(optionLabels(select)).toEqual(['PC', 'Switch']);
  });

  it('offers "no choice" when allowed', () => {
    render(Select, { props: { label: 'Source', options: OPTIONS, value: null, noneLabel: 'None' } });
    const select = screen.getByLabelText<HTMLSelectElement>('Source');
    expect(optionLabels(select)).toEqual(['None', 'PC', 'Switch']);
    expect(select.value).toBe('');
  });

  it('gives the new choice, and null for "no choice"', async () => {
    const onchange = vi.fn();
    render(Select, { props: { label: 'Source', options: OPTIONS, value: 'pc', noneLabel: 'None', onchange } });
    const select = screen.getByLabelText<HTMLSelectElement>('Source');
    await fireEvent.change(select, { target: { value: 'switch' } });
    await fireEvent.change(select, { target: { value: '' } });
    expect(onchange.mock.calls).toEqual([['switch'], [null]]);
  });

  it('updates the bound value', async () => {
    render(SelectHarness);
    await fireEvent.change(screen.getByLabelText('Platform'), { target: { value: 'switch' } });
    expect(screen.getByTestId('value').textContent).toBe('switch');
  });

  it('can be disabled', () => {
    render(Select, { props: { label: 'Platform', options: OPTIONS, value: 'pc', disabled: true } });
    expect(screen.getByLabelText<HTMLSelectElement>('Platform').disabled).toBe(true);
  });
});
