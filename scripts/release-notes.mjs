#!/usr/bin/env node
/*
 * Prints the notes of a version from CHANGELOG.md, for its GitHub release (release.yml):
 *
 *   node scripts/release-notes.mjs 0.3.0                  # the section "## v0.3.0" of CHANGELOG.md
 *   node scripts/release-notes.mjs 0.3.0 path/to/CHANGELOG.md
 *
 * In GitHub Actions the notes are also written to $GITHUB_OUTPUT as `notes`.
 * Exits with 1 and says what to fix when the version has no notes, or when the section
 * "## Non publié" still holds entries: they belong to the version being released.
 */

import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The heading of the changes not released yet */
const UNRELEASED = 'Non publié';

const version = process.argv[2]?.trim().replace(/^v/, '');
const path = process.argv[3] ?? join(ROOT, 'CHANGELOG.md');

/**
 * The sections of the file, by heading: the lines under each "## " heading, up to the next one
 * @param text The content of CHANGELOG.md
 */
function sections(text) {
  const found = new Map();
  let current = null;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const heading = /^## (.+?)\s*$/.exec(line);
    if (heading) {
      current = [];
      found.set(heading[1], current);
    } else if (current !== null) {
      current.push(line);
    }
  }
  return new Map([...found].map(([title, lines]) => [title, lines.join('\n').trim()]));
}

/** Stops with a message that says what to fix */
function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!version) fail('Usage: node scripts/release-notes.mjs <version> [CHANGELOG.md]');

let text;
try {
  text = readFileSync(path, 'utf8');
} catch (error) {
  fail(`Cannot read ${path}: ${error.message}`);
}

const all = sections(text);
const unreleased = all.get(UNRELEASED) ?? '';
if (unreleased !== '') {
  fail(
    `${path}: the section "## ${UNRELEASED}" still has entries. ` +
      `Move them under "## v${version}" (prepare-release skill), then release.`
  );
}

const notes = [...all].find(([title]) => title === `v${version}` || title.startsWith(`v${version} `))?.[1];
if (notes === undefined) fail(`${path}: no section "## v${version}". Write the notes of the version first.`);
if (notes === '') fail(`${path}: the section "## v${version}" is empty. Write the notes of the version first.`);

console.log(notes);
if (process.env.GITHUB_OUTPUT) {
  // A delimiter that cannot appear in the notes
  const delimiter = `NOTES_${Date.now()}`;
  appendFileSync(process.env.GITHUB_OUTPUT, `notes<<${delimiter}\n${notes}\n${delimiter}\n`);
}
