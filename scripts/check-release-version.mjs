#!/usr/bin/env node
/*
 * Checks that the version to release is the same everywhere, before the release workflow builds
 * anything:
 *
 *   node scripts/check-release-version.mjs            # package.json, tauri.conf.json, Cargo.toml
 *   node scripts/check-release-version.mjs v0.2.0     # same, and the tag must be v<version>
 *
 * Prints the version. In GitHub Actions it is also written to $GITHUB_OUTPUT as `version`.
 * Exits with 1 and says which file to fix when the versions differ.
 */

import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

const cargoVersion = /^\[package\][^[]*?^version\s*=\s*"([^"]+)"/m.exec(read('src-tauri/Cargo.toml'));

const versions = {
  'package.json': JSON.parse(read('package.json')).version,
  'src-tauri/tauri.conf.json': JSON.parse(read('src-tauri/tauri.conf.json')).version,
  'src-tauri/Cargo.toml': cargoVersion?.[1],
};

const errors = [];
const version = versions['package.json'];

for (const [file, found] of Object.entries(versions)) {
  if (!found) errors.push(`${file}: no version found`);
  else if (found !== version) errors.push(`${file}: ${found}, package.json says ${version}`);
}

const tag = process.argv[2]?.trim();
if (tag && tag !== `v${version}`) {
  errors.push(`tag ${tag} does not match the version: expected v${version}`);
}

if (errors.length > 0) {
  console.error('The release version is not consistent:');
  for (const error of errors) console.error(`  - ${error}`);
  console.error('Set the same version in package.json, src-tauri/tauri.conf.json and src-tauri/Cargo.toml.');
  process.exit(1);
}

console.log(version);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
