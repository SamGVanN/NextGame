/*
 * Toast and ToastHost: a notification, its details, its dismissal, and the list of them
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import { ValidationError } from '../../../domain/errors/ValidationError';
import Toast from '../../../presentation/components/Toast.svelte';
import ToastHost from '../../../presentation/components/ToastHost.svelte';
import { EN } from '../../../presentation/i18n/en';
import { createNotifications } from '../../../presentation/stores/notifications.svelte';
import { MemoryLogger } from '../../fakes/MemoryLogger';

describe('Toast', () => {
  it('shows an error as an alert, with what to do and the details', () => {
    render(Toast, {
      props: {
        toast: { id: 1, tone: 'error', message: 'It failed.', action: 'Try again.', detail: 'Simulated failure' },
        ondismiss: () => {},
      },
    });
    const alert = screen.getByRole('alert');
    expect(alert.dataset['tone']).toBe('error');
    expect(alert.textContent).toContain('It failed.');
    expect(alert.textContent).toContain('Try again.');
    expect(screen.getByText(EN.common.details)).toBeTruthy();
    expect(screen.getByText('Simulated failure')).toBeTruthy();
  });

  it('shows a success as a status, without empty parts', () => {
    render(Toast, {
      props: { toast: { id: 2, tone: 'success', message: 'Saved', action: '', detail: '' }, ondismiss: () => {} },
    });
    expect(screen.getByRole('status').textContent).toContain('Saved');
    expect(screen.queryByText(EN.common.details)).toBeNull();
  });

  it('asks to be dismissed with its id', async () => {
    const ondismiss = vi.fn();
    render(Toast, {
      props: { toast: { id: 7, tone: 'info', message: 'Note', action: '', detail: '' }, ondismiss },
    });
    await fireEvent.click(screen.getByRole('button', { name: EN.common.dismiss }));
    expect(ondismiss).toHaveBeenCalledWith(7);
  });
});

describe('ToastHost', () => {
  it('shows every toast of the store and removes a dismissed one', async () => {
    const notifications = createNotifications({ logger: new MemoryLogger(), t: EN });
    render(ToastHost, { props: { notifications } });
    notifications.error(new ValidationError('title: Too small'));
    notifications.info('Note');
    await Promise.resolve();
    const region = screen.getByRole('region', { name: EN.common.notifications });
    expect(region.textContent).toContain(EN.errors.validation.message);
    expect(region.textContent).toContain('Note');
    await fireEvent.click(screen.getAllByRole('button', { name: EN.common.dismiss })[0]!);
    expect(region.textContent).not.toContain(EN.errors.validation.message);
  });
});
