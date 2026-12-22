/*
 * Notifications store: toasts, errors with what to do, and the log
 */

import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { ProviderError } from '../../../application/errors/ProviderError';
import { ValidationError } from '../../../domain/errors/ValidationError';
import { EN } from '../../../presentation/i18n/en';
import { AUTO_DISMISS_MS, createNotifications } from '../../../presentation/stores/notifications.svelte';
import { MemoryLogger } from '../../fakes/MemoryLogger';

function setup() {
  const logger = new MemoryLogger();
  return { logger, notifications: createNotifications({ logger, t: EN }) };
}

describe('notifications store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows a success or an information, then removes it by itself', () => {
    const { notifications } = setup();
    notifications.success('Saved');
    notifications.info('Nothing to do');
    expect(notifications.toasts.map((toast) => [toast.tone, toast.message])).toEqual([
      ['success', 'Saved'],
      ['info', 'Nothing to do'],
    ]);
    vi.advanceTimersByTime(AUTO_DISMISS_MS - 1);
    expect(notifications.toasts).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(notifications.toasts).toEqual([]);
  });

  it('keeps an error until the user dismisses it', () => {
    const { notifications } = setup();
    notifications.error(new ValidationError('title: Too small'));
    vi.advanceTimersByTime(AUTO_DISMISS_MS * 10);
    const [toast] = notifications.toasts;
    expect(toast).toMatchObject({
      tone: 'error',
      message: EN.errors.validation.message,
      action: EN.errors.validation.action,
      detail: 'title: Too small',
    });
    notifications.dismiss(toast!.id);
    expect(notifications.toasts).toEqual([]);
  });

  it('dismisses only the toast asked for', () => {
    const { notifications } = setup();
    const first = notifications.info('first');
    notifications.info('second');
    notifications.dismiss(first);
    expect(notifications.toasts.map((toast) => toast.message)).toEqual(['second']);
  });

  it('honours a shorter delay', () => {
    const logger = new MemoryLogger();
    const notifications = createNotifications({ logger, t: EN, autoDismissMs: 10 });
    notifications.success('Saved');
    vi.advanceTimersByTime(10);
    expect(notifications.toasts).toEqual([]);
  });

  it('logs a shown error with its original English message, never the dictionary text', () => {
    const { logger, notifications } = setup();
    notifications.error(new ValidationError('title: Too small'));
    notifications.error('disk full');
    notifications.error(undefined);
    expect(logger.entries).toEqual([
      { level: 'error', message: 'ValidationError shown to the user: title: Too small' },
      { level: 'error', message: 'Error shown to the user: disk full' },
      { level: 'error', message: 'Error shown to the user: (no message)' },
    ]);
  });

  it('shows a refused file with its own text and logs it as info: expected, and the user knows what to do', async () => {
    const { logger, notifications } = setup();
    const refusal = { message: 'This file cannot be imported.', action: 'Choose another file.' };
    const outcome = await notifications.attempt(async () => {
      throw new ValidationError('The file is not valid JSON');
    }, refusal);
    expect(outcome).toEqual({ ok: false });
    expect(notifications.toasts[0]).toMatchObject({ tone: 'error', ...refusal, detail: 'The file is not valid JSON' });
    expect(logger.entries).toEqual([
      { level: 'info', message: 'ValidationError shown to the user: The file is not valid JSON' },
    ]);
  });

  it('does not log a provider error again: the provider already did', () => {
    const { logger, notifications } = setup();
    notifications.error(new ProviderError('rawg', 'network_error', 'RAWG could not be reached'));
    expect(logger.entries).toEqual([]);
    expect(notifications.toasts[0]?.message).toBe('RAWG could not be reached.');
  });

  it('keeps a notice with a link until the user closes it or follows it', () => {
    const { notifications } = setup();
    notifications.notice('NextGame 0.4.0 is available.', { label: 'See it in Settings', href: '/settings' });
    vi.advanceTimersByTime(AUTO_DISMISS_MS * 10);
    expect(notifications.toasts).toMatchObject([
      { tone: 'info', message: 'NextGame 0.4.0 is available.', link: { label: 'See it in Settings', href: '/settings' } },
    ]);
  });

  it('report describes and logs an error without a toast; show then shows it without logging it again', () => {
    const { logger, notifications } = setup();
    const described = notifications.report(new Error('Simulated failure'));
    expect(described).toMatchObject({ ...EN.errors.unexpected, detail: 'Simulated failure' });
    expect(notifications.toasts).toEqual([]);
    expect(logger.entries).toHaveLength(1);
    notifications.show(described);
    expect(notifications.toasts).toMatchObject([{ tone: 'error', message: EN.errors.unexpected.message, link: null }]);
    expect(logger.entries).toHaveLength(1);
  });

  it('attempt gives the value of an action that succeeds, without any toast', async () => {
    const { notifications } = setup();
    await expect(notifications.attempt(async () => 42)).resolves.toEqual({ ok: true, value: 42 });
    expect(notifications.toasts).toEqual([]);
  });

  it('attempt shows the error of an action that fails instead of rejecting', async () => {
    const { logger, notifications } = setup();
    const outcome = await notifications.attempt(async () => {
      throw new Error('Simulated saveAll failure');
    });
    expect(outcome).toEqual({ ok: false });
    expect(notifications.toasts[0]).toMatchObject({
      tone: 'error',
      message: EN.errors.unexpected.message,
      detail: 'Simulated saveAll failure',
    });
    expect(logger.entries).toHaveLength(1);
  });
});
