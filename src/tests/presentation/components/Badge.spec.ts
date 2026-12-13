/*
 * Badge: renders its content with its tone
 */

import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import Badge from '../../../presentation/components/Badge.svelte';
import { textSnippet } from '../snippets';

describe('Badge', () => {
  it('renders its content in the neutral tone by default', () => {
    render(Badge, { props: { children: textSnippet('PC') } });
    expect(screen.getByText('PC').parentElement?.dataset['tone']).toBe('neutral');
  });

  it.each(['accent', 'success', 'warning', 'danger'] as const)('takes the %s tone', (tone) => {
    render(Badge, { props: { tone, children: textSnippet('Finished') } });
    expect(screen.getByText('Finished').parentElement?.dataset['tone']).toBe(tone);
  });
});
