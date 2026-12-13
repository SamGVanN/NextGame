/*
 * Notifications
 * The toasts of the interface. Every failure of a use case goes through `attempt`, which shows it
 * with what to do and logs it: no error of a use case is swallowed.
 */

import type { Logger } from '../../application/ports/Logger';
import { describeError } from '../errors/describeError';
import type { Dictionary, ErrorText } from '../i18n/Dictionary';

/** Kind of a toast: an error stays until the user closes it, the others go away by themselves */
type ToastTone = 'error' | 'success' | 'info';

/**
 * A message shown in a toast
 * @interface
 */
interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
  /** What to do, for an error */
  action: string;
  /** Original message of the error, shown on demand */
  detail: string;
}

/** Outcome of an action run through `attempt` */
type Attempt<T> = { ok: true; value: T } | { ok: false };

/** How long a success or information toast stays, in milliseconds */
const AUTO_DISMISS_MS = 4000;

/**
 * Dependencies of the notifications
 * @interface
 */
interface NotificationsDeps {
  logger: Logger;
  t: Dictionary;
  /** Delay before a success or information toast goes away; tests shorten it */
  autoDismissMs?: number;
}

/**
 * Builds the notifications of the interface
 * @param deps Logger and dictionary
 */
function createNotifications(deps: NotificationsDeps) {
  const delay = deps.autoDismissMs ?? AUTO_DISMISS_MS;
  let toasts = $state<Toast[]>([]);
  let nextId = 1;

  function dismiss(id: number): void {
    toasts = toasts.filter((toast) => toast.id !== id);
  }

  function push(tone: ToastTone, message: string, action = '', detail = ''): number {
    const id = nextId++;
    toasts = [...toasts, { id, tone, message, action, detail }];
    if (tone !== 'error') setTimeout(() => dismiss(id), delay);
    return id;
  }

  /**
   * Shows an error with what to do, and logs it unless its source already did
   * @param caught What a use case threw
   * @param refusal What to say if the action refused a file the user chose (see describeError)
   */
  function error(caught: unknown, refusal?: ErrorText): void {
    const described = describeError(caught, deps.t, refusal);
    // The log takes the original message, never the dictionary: logs stay in English
    if (described.log !== null) {
      const name = caught instanceof Error ? caught.name : 'Error';
      deps.logger[described.log](`${name} shown to the user: ${described.detail || '(no message)'}`);
    }
    push('error', described.message, described.action, described.detail);
  }

  /**
   * Runs an action; if it fails, shows the error instead of letting it go unnoticed
   * @param action Usually a use case call
   * @param refusal What to say if the action refuses a file the user chose (ValidationError)
   */
  async function attempt<T>(action: () => Promise<T>, refusal?: ErrorText): Promise<Attempt<T>> {
    try {
      return { ok: true, value: await action() };
    } catch (caught) {
      error(caught, refusal);
      return { ok: false };
    }
  }

  return {
    get toasts(): readonly Toast[] {
      return toasts;
    },
    success: (message: string) => push('success', message),
    info: (message: string) => push('info', message),
    error,
    dismiss,
    attempt,
  };
}

type Notifications = ReturnType<typeof createNotifications>;

export { AUTO_DISMISS_MS, createNotifications };
export type { Attempt, Notifications, Toast, ToastTone };
