/*
 * TauriLinkOpener: hands the address to the plugin, and turns its refusal into an Error
 */

import { describe, it, expect } from 'vitest';
import { createTauriLinkOpener } from '../../infrastructure/tauri/TauriLinkOpener';

describe('TauriLinkOpener', () => {
  it('asks the plugin to open the address', async () => {
    const opened: string[] = [];
    const links = createTauriLinkOpener(async (url) => {
      opened.push(url);
    });
    await links.open('https://rawg.io/');
    expect(opened).toEqual(['https://rawg.io/']);
  });

  it('rejects with an Error naming the page when the plugin refuses it', async () => {
    const links = createTauriLinkOpener(() => Promise.reject('Not allowed to open url https://example.com/'));
    await expect(links.open('https://example.com/')).rejects.toThrow(
      'Could not open https://example.com/ in the browser: Not allowed to open url https://example.com/'
    );
  });

  it('keeps the message of an Error from the plugin', async () => {
    const links = createTauriLinkOpener(() => Promise.reject(new Error('no browser')));
    await expect(links.open('https://rawg.io/')).rejects.toThrow('in the browser: no browser');
  });
});
