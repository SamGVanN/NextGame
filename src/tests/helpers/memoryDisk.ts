/*
 * Test helper: an in-memory stand-in for @tauri-apps/plugin-fs, limited to the functions the
 * backup adapters use. Used with vi.mock('@tauri-apps/plugin-fs', () => import(...)).
 * A path relative to <appDataDir> is stored under "<AppData>/". Not a spec file.
 */

import { vi } from 'vitest';

/** Same value as the plugin's enum; only AppData is used */
const BaseDirectory = { AppData: 14 } as const;

type Options = { baseDir?: number; recursive?: boolean; createNew?: boolean };

interface StoredFile {
  content: string;
  mtime: Date | null;
}

/** The files of the disk, by full path */
const files = new Map<string, StoredFile>();

/** Clock giving the modification date of a written file */
const clock = { now: () => new Date('2026-12-12T12:00:00.000Z') };

function fullPath(path: string, options?: Options): string {
  return options?.baseDir === BaseDirectory.AppData ? `<AppData>/${path}` : path;
}

function notFound(path: string): Error {
  return new Error(`failed to open file at path: ${path}: The system cannot find the file specified. (os error 2)`);
}

const writeTextFile = vi.fn(async (path: string, data: string, options?: Options) => {
  if (options?.createNew === true && files.has(fullPath(path, options))) {
    throw new Error(`failed to open file at path: ${path}: The file exists. (os error 80)`);
  }
  files.set(fullPath(path, options), { content: data, mtime: clock.now() });
});

const readTextFile = vi.fn(async (path: string, options?: Options) => {
  const file = files.get(fullPath(path, options));
  if (file === undefined) throw notFound(path);
  return file.content;
});

const exists = vi.fn(async (path: string, options?: Options) => {
  const full = fullPath(path, options);
  return files.has(full) || [...files.keys()].some((key) => key.startsWith(`${full}/`));
});

const mkdir = vi.fn(async (_path: string, _options?: Options) => {});

const readDir = vi.fn(async (path: string, options?: Options) => {
  const prefix = `${fullPath(path, options)}/`;
  const names = new Map<string, boolean>();
  for (const key of files.keys()) {
    if (!key.startsWith(prefix)) continue;
    const [name, ...rest] = key.slice(prefix.length).split('/');
    names.set(name!, rest.length === 0);
  }
  return [...names].map(([name, isFile]) => ({ name, isFile, isDirectory: !isFile, isSymlink: false }));
});

const stat = vi.fn(async (path: string, options?: Options) => {
  const file = files.get(fullPath(path, options));
  if (file === undefined) throw notFound(path);
  return { size: new TextEncoder().encode(file.content).length, mtime: file.mtime };
});

const remove = vi.fn(async (path: string, options?: Options) => {
  if (!files.delete(fullPath(path, options))) throw notFound(path);
});

/** Direct access to the disk for the tests */
const disk = {
  files,
  clock,
  /** Empties the disk and forgets the calls */
  reset(): void {
    files.clear();
    clock.now = () => new Date('2026-12-12T12:00:00.000Z');
    for (const fn of [writeTextFile, readTextFile, exists, mkdir, readDir, stat, remove]) fn.mockClear();
  },
};

export { BaseDirectory, disk, exists, mkdir, readDir, readTextFile, remove, stat, writeTextFile };
