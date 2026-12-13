/*
 * Form fields: TextField, NumberField, TextArea, Checkbox, and ConfirmDialog
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import Checkbox from '../../../presentation/components/Checkbox.svelte';
import Modal from '../../../presentation/components/Modal.svelte';
import NumberField from '../../../presentation/components/NumberField.svelte';
import TextArea from '../../../presentation/components/TextArea.svelte';
import TextField from '../../../presentation/components/TextField.svelte';
import { EN } from '../../../presentation/i18n/en';
import { textSnippet } from '../snippets';
import FieldsHarness from './FieldsHarness.test.svelte';

describe('TextField', () => {
  it('is labelled, shows its value, marks a required field and describes it with its hint', () => {
    render(TextField, { props: { label: 'Title', value: 'Hades', required: true, hint: 'The full title' } });
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: /Title/ });
    expect(input.value).toBe('Hades');
    expect(input.required).toBe(true);
    expect(input.getAttribute('aria-describedby')).not.toBeNull();
    expect(screen.getByText('The full title').id).toBe(input.getAttribute('aria-describedby'));
  });

  it('gives each typed value and updates the bound one', async () => {
    const oninput = vi.fn();
    render(TextField, { props: { label: 'Title', value: '', oninput } });
    await fireEvent.input(screen.getByLabelText('Title'), { target: { value: 'Celeste' } });
    expect(oninput).toHaveBeenCalledWith('Celeste');
    render(FieldsHarness);
    await fireEvent.input(screen.getAllByLabelText('Title')[1]!, { target: { value: 'Hollow Knight' } });
    expect(screen.getByTestId('text').textContent).toBe('Hollow Knight');
  });

  it('can be a date input, and disabled', () => {
    render(TextField, { props: { label: 'Release date', value: '2017-02-24', type: 'date', disabled: true } });
    const input = screen.getByLabelText<HTMLInputElement>('Release date');
    expect(input.type).toBe('date');
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-describedby')).toBeNull();
  });
});

describe('NumberField', () => {
  it('is labelled, shows its value, its bounds and its unit', () => {
    render(NumberField, { props: { label: 'Rating', value: 7.5, min: 0, max: 10, step: 0.5, unit: '/ 10' } });
    const input = screen.getByLabelText<HTMLInputElement>('Rating');
    expect(input.value).toBe('7.5');
    expect([input.min, input.max, input.step]).toEqual(['0', '10', '0.5']);
    expect(screen.getByText('/ 10')).toBeTruthy();
  });

  it('shows an empty field for null', () => {
    render(NumberField, { props: { label: 'Metascore', value: null } });
    expect(screen.getByLabelText<HTMLInputElement>('Metascore').value).toBe('');
  });

  it('gives a number, or null for an empty field', async () => {
    const onchange = vi.fn();
    render(NumberField, { props: { label: 'Metascore', value: null, onchange } });
    const input = screen.getByLabelText('Metascore');
    await fireEvent.input(input, { target: { value: '87' } });
    await fireEvent.input(input, { target: { value: '' } });
    expect(onchange.mock.calls).toEqual([[87], [null]]);
  });

  it('updates the bound value', async () => {
    render(FieldsHarness);
    await fireEvent.input(screen.getByLabelText('Main'), { target: { value: '30' } });
    expect(screen.getByTestId('number').textContent).toBe('30');
    await fireEvent.input(screen.getByLabelText('Main'), { target: { value: '' } });
    expect(screen.getByTestId('number').textContent).toBe('null');
  });
});

describe('TextArea', () => {
  it('is labelled and updates the bound value', async () => {
    render(FieldsHarness);
    await fireEvent.input(screen.getByLabelText('Notes'), { target: { value: 'Great game' } });
    expect(screen.getByTestId('notes').textContent).toBe('Great game');
  });

  it('can be disabled', () => {
    render(TextArea, { props: { label: 'Notes', value: 'x', disabled: true } });
    expect(screen.getByLabelText<HTMLTextAreaElement>('Notes').disabled).toBe(true);
  });
});

describe('Checkbox', () => {
  it('is labelled, gives its new state and updates the bound one', async () => {
    const onchange = vi.fn();
    render(Checkbox, { props: { label: 'Owned', checked: true, onchange } });
    await fireEvent.click(screen.getByLabelText('Owned'));
    expect(onchange).toHaveBeenCalledWith(false);
    render(FieldsHarness);
    await fireEvent.click(screen.getByLabelText('Replace'));
    expect(screen.getByTestId('checked').textContent).toBe('true');
  });

  it('can be disabled', () => {
    render(Checkbox, { props: { label: 'Owned', checked: false, disabled: true } });
    expect(screen.getByLabelText<HTMLInputElement>('Owned').disabled).toBe(true);
  });
});

describe('ConfirmDialog', () => {
  it('asks, then runs the action and closes when confirmed', async () => {
    render(FieldsHarness);
    await fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete this game?' });
    expect(dialog.textContent).toContain('It cannot be undone.');
    const confirm = screen.getByRole('button', { name: 'Delete' });
    expect(confirm.dataset['variant']).toBe('danger');
    await fireEvent.click(confirm);
    expect(screen.getByTestId('confirm').textContent).toBe('closed 1');
  });

  it('only closes when cancelled', async () => {
    render(FieldsHarness);
    await fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
    await fireEvent.click(screen.getByRole('button', { name: EN.common.cancel }));
    expect(screen.getByTestId('confirm').textContent).toBe('closed 0');
  });
});

describe('Modal sizes', () => {
  it('is narrow by default and wider on demand', () => {
    render(Modal, { props: { open: true, title: 'Small', children: textSnippet('A') } });
    render(Modal, { props: { open: true, title: 'Form', size: 'xl', children: textSnippet('B') } });
    expect(screen.getByRole('dialog', { name: 'Small' }).dataset['size']).toBe('md');
    expect(screen.getByRole('dialog', { name: 'Form' }).dataset['size']).toBe('xl');
  });
});
