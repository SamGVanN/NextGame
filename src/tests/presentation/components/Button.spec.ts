/*
 * Button: renders its content, passes the attributes through, and is inert when disabled
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import Button from '../../../presentation/components/Button.svelte';
import { textSnippet } from '../snippets';

describe('Button', () => {
  it('renders a secondary button that does not submit by default', () => {
    render(Button, { props: { children: textSnippet('Save') } });
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.dataset['variant']).toBe('secondary');
  });

  it('calls onclick on a click', async () => {
    const onclick = vi.fn();
    render(Button, { props: { variant: 'primary', onclick, children: textSnippet('Add a game') } });
    await fireEvent.click(screen.getByRole('button', { name: 'Add a game' }));
    expect(onclick).toHaveBeenCalledOnce();
    expect(screen.getByRole('button').dataset['variant']).toBe('primary');
  });

  it('ignores clicks when disabled', async () => {
    const onclick = vi.fn();
    render(Button, { props: { disabled: true, onclick, children: textSnippet('Delete') } });
    await fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onclick).not.toHaveBeenCalled();
  });

  it('keeps an extra class and other attributes', () => {
    render(Button, {
      props: { variant: 'danger', type: 'submit', class: 'w-full', title: 'Remove', children: textSnippet('Delete') },
    });
    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button.getAttribute('type')).toBe('submit');
    expect(button.getAttribute('title')).toBe('Remove');
    expect(button.classList.contains('w-full')).toBe(true);
    expect(button.dataset['variant']).toBe('danger');
  });
});
