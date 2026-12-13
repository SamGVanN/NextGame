/*
 * ErrorMessage: what happened, what to do, and the original message on demand
 */

import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import ErrorMessage from '../../../presentation/components/ErrorMessage.svelte';
import { EN } from '../../../presentation/i18n/en';
import { textSnippet } from '../snippets';

describe('ErrorMessage', () => {
  it('shows the message and what to do as an alert', () => {
    render(ErrorMessage, { props: { message: 'It failed.', action: 'Try again.' } });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('It failed.');
    expect(alert.textContent).toContain('Try again.');
    expect(screen.queryByText(EN.common.details)).toBeNull();
  });

  it('keeps the original message under the details', () => {
    render(ErrorMessage, { props: { message: 'It failed.', action: 'Try again.', detail: 'SQLITE_CANTOPEN' } });
    expect(screen.getByText(EN.common.details)).toBeTruthy();
    expect(screen.getByText('SQLITE_CANTOPEN')).toBeTruthy();
  });

  it('shows the buttons it is given', () => {
    render(ErrorMessage, { props: { message: 'It failed.', action: 'Try again.', children: textSnippet('Retry') } });
    expect(screen.getByText('Retry')).toBeTruthy();
  });
});
