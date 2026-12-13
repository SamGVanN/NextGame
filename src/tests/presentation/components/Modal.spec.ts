/*
 * Modal: a native modal dialog with a title, a content and buttons; closing it, by its button or
 * by Escape, sets `open` back to false
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import Modal from '../../../presentation/components/Modal.svelte';
import { EN } from '../../../presentation/i18n/en';
import { textSnippet } from '../snippets';
import ModalHarness from './ModalHarness.test.svelte';

describe('Modal', () => {
  it('shows nothing while closed', () => {
    render(Modal, { props: { open: false, title: 'Game', children: textSnippet('Content') } });
    expect(screen.queryByText('Content')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens as a modal dialog named by its title, with its content and buttons', () => {
    render(Modal, {
      props: { open: true, title: 'Game', children: textSnippet('Content'), footer: textSnippet('Buttons') },
    });
    const dialog = screen.getByRole('dialog', { name: 'Game' });
    expect(dialog instanceof HTMLDialogElement && dialog.open).toBe(true);
    expect(screen.getByText('Content')).toBeTruthy();
    expect(screen.getByText('Buttons')).toBeTruthy();
  });

  it('has no footer without buttons', () => {
    const { container } = render(Modal, { props: { open: true, title: 'Game', children: textSnippet('Content') } });
    expect(container.querySelector('footer')).toBeNull();
  });

  it('closes with its close button and tells the caller', async () => {
    const onclose = vi.fn();
    render(Modal, { props: { open: true, title: 'Game', onclose, children: textSnippet('Content') } });
    await fireEvent.click(screen.getByRole('button', { name: EN.common.close }));
    expect(onclose).toHaveBeenCalledOnce();
    expect(screen.queryByText('Content')).toBeNull();
  });

  it('sets the bound value back to false when closed, and opens again when it becomes true', async () => {
    render(ModalHarness);
    await fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('Content')).toBeTruthy();
    expect(screen.getByTestId('state').textContent).toBe('open');
    // Escape on a native dialog fires its close event
    screen.getByRole('dialog').dispatchEvent(new Event('close'));
    await Promise.resolve();
    expect(screen.getByTestId('state').textContent).toBe('closed');
    await fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByTestId('state').textContent).toBe('open');
  });
});
