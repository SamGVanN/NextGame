/*
 * Component test tooling: a Svelte 5 component renders in the simulated DOM and reacts to a click.
 * Guards the configuration of vitest.config.ts (project "presentation").
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import Counter from './Counter.test.svelte';

describe('component test tooling', () => {
  it('renders a Svelte 5 component and updates it on a click', async () => {
    render(Counter, { props: { start: 2 } });
    const button = screen.getByRole('button');
    expect(button.textContent).toBe('Count: 2');
    await fireEvent.click(button);
    expect(button.textContent).toBe('Count: 3');
  });
});
