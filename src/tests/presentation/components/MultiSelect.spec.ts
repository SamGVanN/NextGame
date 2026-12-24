/*
 * MultiSelect: several choices, shown by their labels, kept in the order of the options; a panel
 * that floats over the page, narrowed by a search, closed by a click outside or Escape
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import MultiSelect from '../../../presentation/components/MultiSelect.svelte';
import { EN } from '../../../presentation/i18n/en';
import SelectHarness from './SelectHarness.test.svelte';

const MODES = [
  { value: 'solo', label: 'Solo' },
  { value: 'coop', label: 'Co-op' },
  { value: 'pvp', label: 'PvP' },
];

const GENRES = [
  { value: 'action', label: 'Action' },
  { value: 'rpg', label: 'RPG' },
  { value: 'arpg', label: 'Action RPG' },
  { value: 'epic', label: 'Épique' },
];

function trigger(): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>('button');
}

async function openList(): Promise<void> {
  await fireEvent.click(trigger());
}

function search(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('searchbox');
}

function shownLabels(): string[] {
  return screen.queryAllByRole('checkbox').map((box) => box.closest('label')?.textContent?.trim() ?? '');
}

describe('MultiSelect', () => {
  it('is labelled, summarises an empty selection and starts closed', () => {
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
    expect(screen.getByRole('group', { name: 'Modes' })).toBeTruthy();
    expect(trigger().textContent).toContain(EN.common.noSelection);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('shows the selected labels in the order of the options, in full on hover', () => {
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: ['pvp', 'solo'] } });
    expect(trigger().textContent).toContain('Solo, PvP');
    expect(trigger().title).toBe('Solo, PvP');
  });

  it('opens on a click, with the selected options ticked and the search focused', async () => {
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: ['coop', 'pvp'] } });
    await openList();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByLabelText<HTMLInputElement>('Co-op').checked).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>('Solo').checked).toBe(false);
    expect(document.activeElement).toBe(search());
    expect(search().getAttribute('aria-label')).toBe(EN.common.searchChoices('Modes'));
  });

  it('closes on a second click on the field', async () => {
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
    await openList();
    await openList();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('gives the new selection in the order of the options', async () => {
    const onchange = vi.fn();
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: ['pvp'], onchange } });
    await openList();
    await fireEvent.click(screen.getByLabelText('Solo'));
    expect(onchange).toHaveBeenLastCalledWith(['solo', 'pvp']);
  });

  it('updates the bound values and the labels shown when ticking and unticking', async () => {
    render(SelectHarness);
    const modes = screen.getByRole('button', { name: EN.common.noSelection });
    await fireEvent.click(modes);
    await fireEvent.click(screen.getByLabelText('PvP'));
    await fireEvent.click(screen.getByLabelText('Solo'));
    expect(screen.getByTestId('values').textContent).toBe('solo,pvp');
    expect(modes.textContent).toContain('Solo, PvP');
    await fireEvent.click(screen.getByLabelText('PvP'));
    expect(screen.getByTestId('values').textContent).toBe('solo');
    expect(modes.textContent).toContain('Solo');
    expect(modes.textContent).not.toContain('PvP');
  });

  describe('search', () => {
    it('keeps only the choices that contain the text typed, whatever the case', async () => {
      render(MultiSelect, { props: { label: 'Genres', options: GENRES, values: [] } });
      await openList();
      await fireEvent.input(search(), { target: { value: 'RP' } });
      expect(shownLabels()).toEqual(['RPG', 'Action RPG']);
      await fireEvent.input(search(), { target: { value: 'rp' } });
      expect(shownLabels()).toEqual(['RPG', 'Action RPG']);
    });

    it('ignores accents', async () => {
      render(MultiSelect, { props: { label: 'Genres', options: GENRES, values: [] } });
      await openList();
      await fireEvent.input(search(), { target: { value: 'epi' } });
      expect(shownLabels()).toEqual(['Épique']);
    });

    it('says when nothing matches, and shows everything again once cleared', async () => {
      render(MultiSelect, { props: { label: 'Genres', options: GENRES, values: [] } });
      await openList();
      await fireEvent.input(search(), { target: { value: 'zzz' } });
      expect(shownLabels()).toEqual([]);
      expect(screen.getByText(EN.common.noMatch)).toBeTruthy();
      await fireEvent.input(search(), { target: { value: '' } });
      expect(shownLabels()).toEqual(['Action', 'RPG', 'Action RPG', 'Épique']);
    });

    it('keeps the selected values hidden by the search', async () => {
      const onchange = vi.fn();
      render(MultiSelect, { props: { label: 'Genres', options: GENRES, values: ['rpg'], onchange } });
      await openList();
      await fireEvent.input(search(), { target: { value: 'piq' } });
      await fireEvent.click(screen.getByLabelText('Épique'));
      expect(onchange).toHaveBeenLastCalledWith(['rpg', 'epic']);
    });

    it('does not submit the form around it on Enter', async () => {
      render(MultiSelect, { props: { label: 'Genres', options: GENRES, values: [] } });
      await openList();
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      search().dispatchEvent(enter);
      expect(enter.defaultPrevented).toBe(true);
    });

    it('starts empty again on the next opening', async () => {
      render(MultiSelect, { props: { label: 'Genres', options: GENRES, values: [] } });
      await openList();
      await fireEvent.input(search(), { target: { value: 'rpg' } });
      await openList();
      await openList();
      expect(search().value).toBe('');
      expect(shownLabels()).toHaveLength(4);
    });
  });

  describe('closing', () => {
    it('closes on a click outside, and stays open on a click inside', async () => {
      render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
      await openList();
      await fireEvent.pointerDown(screen.getByLabelText('Solo'));
      expect(screen.queryAllByRole('checkbox')).toHaveLength(3);
      await fireEvent.pointerDown(document.body);
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('closes on Escape without letting the window around it close, and gives the focus back', async () => {
      const onkeydown = vi.fn();
      document.addEventListener('keydown', onkeydown);
      render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
      await openList();
      const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      search().dispatchEvent(escape);
      await Promise.resolve();
      expect(escape.defaultPrevented).toBe(true);
      expect(onkeydown).not.toHaveBeenCalled();
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
      expect(document.activeElement).toBe(trigger());
      document.removeEventListener('keydown', onkeydown);
    });

    it('lets Escape through while closed', async () => {
      render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
      const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      trigger().dispatchEvent(escape);
      expect(escape.defaultPrevented).toBe(false);
    });

    it('closes when the page scrolls, but not when its own choices scroll', async () => {
      render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
      await openList();
      await fireEvent.scroll(screen.getByRole('list'));
      expect(screen.queryAllByRole('checkbox')).toHaveLength(3);
      await fireEvent.scroll(document);
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    });

    it('closes when the window is resized', async () => {
      render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
      await openList();
      await fireEvent(window, new Event('resize'));
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    });

    it('closes when the focus leaves it', async () => {
      render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
      await openList();
      const outside = document.createElement('button');
      document.body.append(outside);
      await fireEvent.focusOut(search(), { relatedTarget: outside });
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
      outside.remove();
    });
  });

  describe('placement', () => {
    function placeField(top: number, bottom: number): void {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
        { top, bottom, left: 10, width: 200, right: 210, height: bottom - top, x: 10, y: top, toJSON: () => ({}) },
      );
    }

    it('floats under the field, at its width, without moving the page', async () => {
      placeField(100, 130);
      render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
      await openList();
      const panel = screen.getByRole('searchbox').parentElement as HTMLElement;
      expect(panel.classList.contains('fixed')).toBe(true);
      expect(panel.style.top).toBe('134px');
      expect(panel.style.left).toBe('10px');
      expect(panel.style.width).toBe('200px');
      vi.restoreAllMocks();
    });

    it('opens above the field when the room below is short', async () => {
      placeField(window.innerHeight - 60, window.innerHeight - 30);
      render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [] } });
      await openList();
      const panel = screen.getByRole('searchbox').parentElement as HTMLElement;
      expect(panel.style.top).toBe('');
      expect(panel.style.bottom).toBe('64px');
      vi.restoreAllMocks();
    });
  });

  it('can be disabled', async () => {
    render(MultiSelect, { props: { label: 'Modes', options: MODES, values: [], disabled: true } });
    expect(screen.getByRole<HTMLFieldSetElement>('group', { name: 'Modes' }).disabled).toBe(true);
    expect(trigger().disabled).toBe(true);
    await openList();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });
});
