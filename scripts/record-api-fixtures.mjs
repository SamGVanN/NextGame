#!/usr/bin/env node
/*
 * Records real answers of RAWG, Twitch and IGDB into src/tests/fixtures/, for the adapter tests.
 * Run it by hand, again when an API changes its format:
 *
 *   PowerShell:  $env:RAWG_API_KEY='…'; $env:IGDB_CLIENT_ID='…'; $env:IGDB_CLIENT_SECRET='…'
 *                node scripts/record-api-fixtures.mjs
 *
 * An API whose keys are not given is skipped: its fixtures stay as they are.
 * The keys are read from the environment only. They are replaced by placeholders in what is
 * written (RAWG repeats its key in the `next` URL), and a file that would still hold one is not
 * written. The Twitch token is never recorded: its fixture is written by hand.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'tests', 'fixtures');
const TITLE = 'Hollow Knight';
// One meaningless word: RAWG answers fuzzy matches to a sentence, never an empty list
const NOTHING = 'qxzvqxzvqxzvkwpj';

const env = (name) => process.env[name]?.trim() || null;

const rawgKey = env('RAWG_API_KEY');
const igdbClientId = env('IGDB_CLIENT_ID');
const igdbClientSecret = env('IGDB_CLIENT_SECRET');
const secrets = new Map(
  [
    [rawgKey, 'RAWG_API_KEY'],
    [igdbClientId, 'IGDB_CLIENT_ID'],
    [igdbClientSecret, 'IGDB_CLIENT_SECRET'],
  ].filter(([secret]) => secret !== null)
);
if (secrets.size === 0) {
  console.error('Give RAWG_API_KEY, or IGDB_CLIENT_ID and IGDB_CLIENT_SECRET, or all three');
  process.exit(1);
}

/** Writes a fixture, secrets replaced by their placeholder; refuses if one is still there */
function record(path, content) {
  let text = JSON.stringify(content, null, 2) + '\n';
  for (const [secret, placeholder] of secrets) {
    for (const form of new Set([secret, encodeURIComponent(secret)])) text = text.split(form).join(placeholder);
  }
  for (const secret of secrets.keys()) {
    if (text.includes(secret)) throw new Error(`${path} would hold a secret: not written`);
  }
  const file = join(FIXTURES, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  console.log(`written: src/tests/fixtures/${path}`);
}

/** Sends a request and keeps its status and JSON body */
async function call(url, init = {}) {
  const response = await fetch(url, init);
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: response.status, body };
}

/** RAWG: a search, an empty search, a refused key */
async function recordRawg() {
  const rawg = (key, search) =>
    call(`https://api.rawg.io/api/games?${new URLSearchParams({ key, search, page_size: '3' })}`);
  const rawgSearch = await rawg(rawgKey, TITLE);
  if (rawgSearch.status !== 200) throw new Error(`RAWG answered ${rawgSearch.status}: check RAWG_API_KEY`);
  record('rawg/search.json', rawgSearch.body);
  record('rawg/search-empty.json', (await rawg(rawgKey, NOTHING)).body);
  record('rawg/invalid-key.json', await rawg('0123456789abcdef0123456789abcdef', TITLE));
}

if (rawgKey !== null) await recordRawg();
else console.log('RAWG skipped: no RAWG_API_KEY');

if (igdbClientId === null || igdbClientSecret === null) {
  console.log('IGDB skipped: no IGDB_CLIENT_ID and IGDB_CLIENT_SECRET');
  process.exit(0);
}

// Twitch: a refused secret. A real token is obtained but never written.
const token = (clientSecret) =>
  call('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: igdbClientId, client_secret: clientSecret, grant_type: 'client_credentials' }).toString(),
  });
record('twitch/invalid-secret.json', await token('not-the-secret'));
const granted = await token(igdbClientSecret);
if (granted.status !== 200) throw new Error(`Twitch answered ${granted.status}: check IGDB_CLIENT_ID and IGDB_CLIENT_SECRET`);
secrets.set(granted.body.access_token, 'IGDB_TOKEN');

// IGDB: a search, an empty search, a refused token, with the query of IgdbProvider
const igdb = (accessToken, search) =>
  call('https://api.igdb.com/v4/games', {
    method: 'POST',
    headers: { 'Client-ID': igdbClientId, Authorization: `Bearer ${accessToken}`, 'Content-Type': 'text/plain' },
    body: `search "${search}"; fields name, first_release_date, cover.image_id, platforms.name; limit 3;`,
  });
const igdbSearch = await igdb(granted.body.access_token, TITLE);
if (igdbSearch.status !== 200) throw new Error(`IGDB answered ${igdbSearch.status}`);
record('igdb/search.json', igdbSearch.body);
record('igdb/search-empty.json', (await igdb(granted.body.access_token, NOTHING)).body);
record('igdb/invalid-token.json', await igdb('not-a-token', TITLE));
