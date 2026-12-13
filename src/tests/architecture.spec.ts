/*
 * Architecture guards (docs/REFERENCE/architecture.md):
 * - the interface never imports the infrastructure: only src/composition-root.ts does;
 * - Svelte files use Svelte 5 only, no Svelte 4 syntax.
 * They read the source files, so they hold for every later phase.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const SRC = fileURLToPath(new URL('..', import.meta.url));

/**
 * Every file below a folder of src/ whose name ends with one of the extensions
 */
function filesIn(folder: string, extensions: readonly string[]): string[] {
  return readdirSync(join(SRC, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && extensions.some((extension) => entry.name.endsWith(extension)))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** The module specifiers of a file: static imports, re-exports and dynamic imports */
function importsOf(source: string): string[] {
  const pattern = /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g;
  return [...source.matchAll(pattern)].map((match) => match[1]!);
}

/** Tells whether a module specifier points into src/infrastructure */
function isInfrastructure(specifier: string): boolean {
  return /(^|\/)infrastructure(\/|$)/.test(specifier);
}

/** Svelte 4 syntax that Svelte 5 replaces, with what to use instead */
const SVELTE_4_SYNTAX: readonly { name: string; pattern: RegExp }[] = [
  { name: 'export let (use $props)', pattern: /\bexport\s+let\b/ },
  { name: '$: (use $derived or $effect)', pattern: /^\s*\$:/m },
  { name: 'on: directive (use onclick...)', pattern: /\son:[a-z]+/ },
  { name: '<slot> (use snippets)', pattern: /<slot[\s/>]/ },
  { name: 'createEventDispatcher (use callback props)', pattern: /\bcreateEventDispatcher\b/ },
  { name: '$$props / $$restProps (use $props)', pattern: /\$\$(rest)?[pP]rops\b/ },
  { name: 'beforeUpdate / afterUpdate (use $effect.pre / $effect)', pattern: /\b(beforeUpdate|afterUpdate)\b/ },
];

/** The Svelte 4 syntax found in a source */
function svelte4SyntaxIn(source: string): string[] {
  return SVELTE_4_SYNTAX.filter(({ pattern }) => pattern.test(source)).map(({ name }) => name);
}

const INTERFACE_FILES = [
  ...filesIn('presentation', ['.ts', '.svelte']),
  ...filesIn('routes', ['.ts', '.svelte']),
];
const SVELTE_FILES = filesIn('.', ['.svelte']);

describe('the interface does not import the infrastructure', () => {
  it('checks every file of src/presentation and src/routes', () => {
    expect(INTERFACE_FILES.length).toBeGreaterThan(20);
  });

  it('finds no import of infrastructure/ in them', () => {
    const offenders = INTERFACE_FILES.flatMap((file) =>
      importsOf(readFileSync(file, 'utf8'))
        .filter(isInfrastructure)
        .map((specifier) => `${relative(SRC, file)} imports ${specifier}`)
    );
    expect(offenders).toEqual([]);
  });

  it('recognises an import of the infrastructure in every form', () => {
    const source = [
      "import { ConsoleLogger } from '../../infrastructure/logging/ConsoleLogger';",
      "export { x } from '../infrastructure/x';",
      "const m = await import('../../infrastructure/database/connection');",
      "import '../infrastructure/side-effect';",
      "import { t } from '$presentation/i18n/locale';",
    ].join('\n');
    expect(importsOf(source).filter(isInfrastructure)).toHaveLength(4);
  });
});

describe('Svelte 5 only', () => {
  it('checks every Svelte file of src', () => {
    expect(SVELTE_FILES.length).toBeGreaterThan(15);
  });

  it('finds no Svelte 4 syntax', () => {
    const offenders = SVELTE_FILES.flatMap((file) =>
      svelte4SyntaxIn(readFileSync(file, 'utf8')).map((name) => `${relative(SRC, file)}: ${name}`)
    );
    expect(offenders).toEqual([]);
  });

  it.each([
    ['export let title;', 'export let (use $props)'],
    ['  $: doubled = count * 2;', '$: (use $derived or $effect)'],
    ['<button on:click={save}>', 'on: directive (use onclick...)'],
    ['<slot />', '<slot> (use snippets)'],
    ['<slot name="footer">', '<slot> (use snippets)'],
    ['const dispatch = createEventDispatcher();', 'createEventDispatcher (use callback props)'],
    ['{...$$restProps}', '$$props / $$restProps (use $props)'],
    ['afterUpdate(() => {});', 'beforeUpdate / afterUpdate (use $effect.pre / $effect)'],
  ])('recognises %s', (source, name) => {
    expect(svelte4SyntaxIn(source)).toEqual([name]);
  });

  it('does not mistake Svelte 5 code for Svelte 4', () => {
    const source = [
      "let { title, onclose }: Props = $props();",
      'const doubled = $derived(count * 2);',
      '<button onclick={save} aria-label="Close">',
      '{@render children()}',
      '<dialog onclose={handleClose}>',
    ].join('\n');
    expect(svelte4SyntaxIn(source)).toEqual([]);
  });
});

describe('the values of the lists are never deleted (AGENTS.md, rule 6)', () => {
  /** The code of a source, without its comments: a comment may say "there is no delete" */
  const codeOf = (path: string) =>
    readFileSync(join(SRC, path), 'utf8')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
  const DELETION = /\b(delete|remove)\w*\s*\(/i;

  it.each([
    'domain/ports/ReferenceListRepository.ts',
    'infrastructure/database/repositories/SqliteReferenceListRepository.ts',
    'presentation/stores/referenceLists.svelte.ts',
    'presentation/components/ReferenceListEditor.svelte',
    'presentation/pages/ValuesPage.svelte',
  ])('%s has no deletion', (path) => {
    expect(codeOf(path)).not.toMatch(DELETION);
  });

  it('recognises a deletion', () => {
    expect('  delete(id: string): Promise<void>;').toMatch(DELETION);
    expect('await repository.removeItem(id)').toMatch(DELETION);
    expect('archive(item: ReferenceItem)').not.toMatch(DELETION);
  });
});
