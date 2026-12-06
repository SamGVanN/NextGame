#!/usr/bin/env node
/**
 * Check that docs/DEVELOPMENT/development.md matches the project's toolchain
 * and build configuration.
 *
 * Usage:
 *   node .opencode/skills/update-developer-docs/scripts/check-docs-drift.mjs [repo-root]
 *
 * Exits with code 1 when drift or missing build prerequisites are found.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(process.argv[2] ?? resolve(scriptDir, '../../../..'));

const results = [];
const pass = (message) => results.push({ level: 'ok', message });
const warn = (message) => results.push({ level: 'warn', message });
const fail = (message) => results.push({ level: 'fail', message });

const docPath = 'docs/DEVELOPMENT/development.md';

const readText = (relPath) => {
  try {
    return readFileSync(resolve(root, relPath), 'utf8');
  } catch (error) {
    fail(`cannot read ${relPath}: ${error.message}`);
    return null;
  }
};

const readJson = (relPath) => {
  const text = readText(relPath);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    fail(`cannot parse ${relPath}: ${error.message}`);
    return null;
  }
};

const doc = readText(docPath);
const pkg = readJson('package.json');
const tauri = readJson('src-tauri/tauri.conf.json');

function printResults() {
  const prefix = { ok: '[ok]  ', warn: '[warn]', fail: '[FAIL]' };
  console.log(`Developer docs drift check — ${root}`);
  console.log('');
  for (const { level, message } of results) {
    console.log(`${prefix[level]} ${message}`);
  }
  const failures = results.filter((result) => result.level === 'fail').length;
  const warnings = results.filter((result) => result.level === 'warn').length;
  console.log('');
  if (failures > 0) {
    console.log(`${failures} failure(s), ${warnings} warning(s). Update ${docPath} and the build setup.`);
  } else {
    console.log(`No drift detected (${warnings} warning(s)).`);
  }
}

if (doc === null || pkg === null || tauri === null) {
  printResults();
  process.exit(1);
}

const majorOf = (range) => {
  const match = String(range ?? '').match(/(\d+)/);
  return match ? Number(match[1]) : null;
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const prerequisiteValue = (label) => {
  const re = new RegExp(`^\\|\\s*${escapeRegExp(label)}\\s*\\|\\s*([^|]+?)\\s*\\|`, 'm');
  const match = doc.match(re);
  return match ? match[1].trim() : null;
};

const checkEngine = (engineName, label) => {
  const range = pkg.engines?.[engineName];
  const documented = prerequisiteValue(label);

  if (range === undefined) {
    warn(`package.json has no engines.${engineName}; cannot check the ${label} prerequisite`);
    return;
  }
  if (documented === null) {
    fail(`prerequisites table has no "${label}" row`);
    return;
  }

  const minimum = majorOf(range);
  if (minimum === null) {
    warn(`cannot read a major version from engines.${engineName} ("${range}")`);
    return;
  }
  if (!new RegExp(`(^|\\D)${minimum}(\\D|$)`).test(documented)) {
    fail(`engines.${engineName} is "${range}" (major ${minimum}) but the guide says "${documented}"`);
    return;
  }
  pass(`${label} minimum matches engines.${engineName} (${minimum})`);
};

checkEngine('node', 'Node.js');
checkEngine('npm', 'npm');

// Every documented "npm run <script>" must exist in package.json.
const documentedScripts = new Set(
  [...doc.matchAll(/npm run ([a-z0-9:_-]+)/gi)].map((match) => match[1]),
);
const missingScripts = [...documentedScripts].filter((name) => !pkg.scripts?.[name]);
if (missingScripts.length > 0) {
  fail(`guide references missing package.json scripts: ${missingScripts.join(', ')}`);
} else if (documentedScripts.size > 0) {
  pass(`all ${documentedScripts.size} documented npm scripts exist`);
}

for (const name of ['dev', 'build', 'tauri', 'typecheck', 'test', 'check']) {
  if (pkg.scripts?.[name] && !doc.includes(`npm run ${name}`)) {
    warn(`package.json script "${name}" is not documented`);
  }
}

if (!pkg.scripts?.build) {
  fail('package.json has no build script');
}

const build = tauri.build ?? {};

if (!build.frontendDist) {
  fail('tauri.conf.json is missing build.frontendDist');
} else if (!doc.includes(build.frontendDist)) {
  fail(`guide does not mention the current frontendDist "${build.frontendDist}"`);
} else {
  pass(`frontendDist is documented (${build.frontendDist})`);
}

if (build.devUrl && !doc.includes(build.devUrl)) {
  fail(`guide does not mention the current devUrl "${build.devUrl}"`);
} else if (build.devUrl) {
  pass(`devUrl is documented (${build.devUrl})`);
}

for (const hookName of ['beforeBuildCommand', 'beforeDevCommand']) {
  const hook = build[hookName];
  if (hook && !doc.includes(hook)) {
    warn(`guide does not mention ${hookName} ("${hook}")`);
  }
}

// Detect the build-hook recursion: beforeBuildCommand -> npm run build -> tauri build.
const beforeBuild = build.beforeBuildCommand?.trim();
const hookScript = beforeBuild?.match(/^npm run ([a-z0-9:_-]+)/i)?.[1];
if (
  hookScript &&
  pkg.scripts?.[hookScript] &&
  /\btauri\s+build\b|\bnpm run tauri\b/.test(pkg.scripts[hookScript])
) {
  fail(`recursive build: build script "${hookScript}" (${beforeBuild}) invokes tauri build`);
} else if (hookScript) {
  pass(`beforeBuildCommand is not recursive (${beforeBuild})`);
}

if (pkg.name) {
  const binary = `src-tauri/target/release/${pkg.name}`;
  if (doc.includes(binary)) {
    pass(`binary path is documented (${binary})`);
  } else {
    warn(`guide does not mention the expected binary path (${binary})`);
  }
}

for (const [file, label] of [
  ['src-tauri/build.rs', 'Tauri build script'],
  ['src-tauri/icons/icon.png', 'Tauri window icon'],
]) {
  if (existsSync(resolve(root, file))) {
    pass(`${label} exists (${file})`);
  } else {
    fail(`missing ${file} (${label})`);
  }
}

const bundleIcons = Array.isArray(tauri.bundle?.icon) ? tauri.bundle.icon : [];
for (const icon of bundleIcons) {
  const iconPath = `src-tauri/${icon}`;
  if (existsSync(resolve(root, iconPath))) {
    pass(`bundle icon exists (${iconPath})`);
  } else {
    fail(`missing bundle icon ${iconPath}`);
  }
}

printResults();
process.exit(results.some((result) => result.level === 'fail') ? 1 : 0);
