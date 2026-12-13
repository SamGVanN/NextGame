/*
 * NavBar: the three pages, the current one marked
 */

import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import NavBar from '../../../presentation/components/NavBar.svelte';
import { EN } from '../../../presentation/i18n/en';

function currentLinks(): string[] {
  return screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent?.trim() ?? '');
}

describe('NavBar', () => {
  it('links the three pages', () => {
    render(NavBar, { props: { currentPath: '/' } });
    const links = screen.getAllByRole('link').map((link) => [link.textContent?.trim(), link.getAttribute('href')]);
    expect(links).toEqual([
      [EN.nav.lists, '/'],
      [EN.nav.ranking, '/ranking'],
      [EN.nav.settings, '/settings'],
    ]);
  });

  it.each([
    ['/', EN.nav.lists],
    ['/lists/values', EN.nav.lists],
    ['/ranking', EN.nav.ranking],
    ['/settings', EN.nav.settings],
    ['/settings/lists', EN.nav.settings],
  ])('marks only the current page for %s', (path, label) => {
    render(NavBar, { props: { currentPath: path } });
    expect(currentLinks()).toEqual([label]);
  });

  it.each(['/rankingx', '/listsx'])('marks no page for the unknown path %s', (path) => {
    render(NavBar, { props: { currentPath: path } });
    expect(currentLinks()).toEqual([]);
  });
});
