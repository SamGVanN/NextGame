/*
 * scripts/release-notes.mjs: the notes of a version, read from CHANGELOG.md by the release
 * workflow. Run as the workflow runs it, on sample files.
 */

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../../scripts/release-notes.mjs', import.meta.url));
const CHANGELOG = fileURLToPath(new URL('../../../CHANGELOG.md', import.meta.url));

/**
 * Runs the script on a CHANGELOG with this content
 * @param content The CHANGELOG, or null for the one of the repository
 * @param version The version asked
 */
function run(content: string | null, version: string, env: Record<string, string> = {}) {
  let path = CHANGELOG;
  if (content !== null) {
    path = join(mkdtempSync(join(tmpdir(), 'nextgame-notes-')), 'CHANGELOG.md');
    writeFileSync(path, content);
  }
  const result = spawnSync(process.execPath, [SCRIPT, version, path], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_OUTPUT: '', ...env },
  });
  return { status: result.status, out: result.stdout.trim(), err: result.stderr.trim() };
}

const SAMPLE = [
  '# Journal des versions',
  '',
  '## Non publié',
  '',
  '## v0.4.0',
  '',
  '### Nouveautés',
  '',
  '- Mises à jour depuis Settings.',
  '',
  '## v0.3.0',
  '',
  '- Première version.',
  '',
].join('\n');

describe('release-notes script', () => {
  it('prints the section of the version, up to the next one', () => {
    expect(run(SAMPLE, '0.4.0')).toEqual({ status: 0, out: '### Nouveautés\n\n- Mises à jour depuis Settings.', err: '' });
    expect(run(SAMPLE, '0.3.0').out).toBe('- Première version.');
  });

  it('accepts the tag as well as the version, and a date after the heading', () => {
    expect(run(SAMPLE.replace('## v0.4.0', '## v0.4.0 (2027-01-10)'), 'v0.4.0').out).toContain('Mises à jour');
  });

  it('reads files with Windows line endings', () => {
    expect(run(SAMPLE.replace(/\n/g, '\r\n'), '0.3.0').out).toBe('- Première version.');
  });

  it('refuses a version without notes, saying what to do', () => {
    const result = run(SAMPLE, '0.5.0');
    expect(result.status).toBe(1);
    expect(result.err).toContain('no section "## v0.5.0"');
  });

  it('refuses an empty section', () => {
    const result = run(SAMPLE.replace('- Première version.', ''), '0.3.0');
    expect(result.status).toBe(1);
    expect(result.err).toContain('is empty');
  });

  it('refuses to release while changes are still under "Non publié"', () => {
    const result = run(SAMPLE.replace('## Non publié\n', '## Non publié\n\n- Oublié.\n'), '0.4.0');
    expect(result.status).toBe(1);
    expect(result.err).toContain('Move them under "## v0.4.0"');
  });

  it('says it cannot read a missing file, and how to call it', () => {
    const missing = spawnSync(process.execPath, [SCRIPT, '0.4.0', join(tmpdir(), 'no-such-dir', 'CHANGELOG.md')], { encoding: 'utf8' });
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('Cannot read');
    const usage = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' });
    expect(usage.status).toBe(1);
    expect(usage.stderr).toContain('Usage');
  });

  it('gives the notes to the workflow as a multi-line output', () => {
    const output = join(mkdtempSync(join(tmpdir(), 'nextgame-output-')), 'output');
    writeFileSync(output, '');
    expect(run(SAMPLE, '0.3.0', { GITHUB_OUTPUT: output }).status).toBe(0);
    expect(readFileSync(output, 'utf8')).toMatch(/^notes<<(NOTES_\d+)\n- Première version\.\n\1\n$/);
  });

  it('finds the section "Non publié" of the repository changelog empty or filled, never missing', () => {
    expect(readFileSync(CHANGELOG, 'utf8')).toMatch(/^## Non publié$/m);
  });
});
