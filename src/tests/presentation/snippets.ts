/*
 * Test helper: a snippet of plain text, to fill the children of a component under test.
 * Not a spec file.
 */

import { createRawSnippet } from 'svelte';

/**
 * A snippet that renders a text in a <span>
 * @param content The text, without markup
 */
function textSnippet(content: string) {
  return createRawSnippet(() => ({ render: () => `<span>${content}</span>` }));
}

export { textSnippet };
