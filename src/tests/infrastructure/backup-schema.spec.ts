/*
 * Backup file format tests: writing, reading, and every way a file is refused
 */

import { describe, it, expect } from 'vitest';
import { ValidationError } from '../../domain/errors/ValidationError';
import { BACKUP_FORMAT, BACKUP_VERSION, parseBackup, serializeBackup } from '../../infrastructure/backup/backupSchema';
import { LIBRARY_IDS, fullLibrary } from '../helpers/library';

const META = { appVersion: '0.1.0', exportedAt: new Date('2026-12-12T10:00:00.000Z') };

/** The file of fullLibrary(), as a mutable object to break it */
function fileObject(): Record<string, any> {
  return JSON.parse(serializeBackup(fullLibrary(), META));
}

/** The message of the ValidationError raised when reading this content */
function refusal(content: unknown): string {
  const text = typeof content === 'string' ? content : JSON.stringify(content);
  try {
    parseBackup(text);
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationError);
    return (error as ValidationError).message;
  }
  throw new Error('The file was accepted');
}

describe('serializeBackup', () => {
  it('writes the single format of data-safety.md', () => {
    const file = fileObject();
    expect(Object.keys(file)).toEqual(['format', 'version', 'exportedAt', 'appVersion', 'data']);
    expect(file).toMatchObject({ format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: '2026-12-12T10:00:00.000Z', appVersion: '0.1.0' });
    expect(Object.keys(file.data)).toEqual(['platforms', 'sources', 'genres', 'games']);
    expect(file.data.games[0].createdAt).toBe('2026-01-02T03:04:05.678Z');
  });

  it('writes indented JSON, readable by a person', () => {
    expect(serializeBackup(fullLibrary(), META)).toContain('\n  "format": "nextgame-backup"');
  });
});

describe('parseBackup', () => {
  it('reads back exactly what was written, archived entries and every field included', () => {
    expect(parseBackup(serializeBackup(fullLibrary(), META))).toEqual(fullLibrary());
  });

  it('reads an empty library', () => {
    const empty = { platforms: [], sources: [], genres: [], games: [] };
    expect(parseBackup(serializeBackup(empty, META))).toEqual(empty);
  });

  it('refuses broken JSON', () => {
    expect(refusal('{"format": "nextgame-backup", ')).toMatch(/^The file is not valid JSON: /);
  });

  it.each([
    { name: 'another format', content: { format: 'excel', version: 1 } },
    { name: 'no format', content: { version: 1, data: {} } },
    { name: 'an array', content: [] },
    { name: 'null', content: null },
    { name: 'a number', content: 42 },
  ])('refuses a file that is not a backup: $name', ({ content }) => {
    expect(refusal(content)).toBe('This file is not a NextGame backup: "format" must be "nextgame-backup"');
  });

  it('refuses a file of a newer version, saying so', () => {
    expect(refusal({ ...fileObject(), version: 3 })).toBe(
      'This file comes from a newer version of NextGame (backup version 3, this version reads up to 2)'
    );
  });

  describe('a file of version 1, before the banner and the optional platform', () => {
    /** The library as NextGame 0.1.0 wrote it: one image, no banner field, a platform everywhere */
    function version1(coverUrl: string | null): Record<string, any> {
      const file = fileObject();
      file.version = 1;
      for (const game of file.data.games) {
        delete game.bannerUrl;
        game.platformId ??= LIBRARY_IDS.pc;
      }
      file.data.games[0].coverUrl = coverUrl;
      return file;
    }

    const read = (file: Record<string, any>) => parseBackup(JSON.stringify(file)).games[0]!;

    it('moves an image of RAWG to the banner', () => {
      const image = 'https://media.rawg.io/media/games/elden-ring.jpg';
      expect(read(version1(image))).toMatchObject({ coverUrl: null, bannerUrl: image });
    });

    it('keeps any other image as the cover, without banner', () => {
      const igdb = 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg';
      expect(read(version1(igdb))).toMatchObject({ coverUrl: igdb, bannerUrl: null });
      const typed = 'http://media.rawg.io/typed.jpg';
      expect(read(version1(typed))).toMatchObject({ coverUrl: typed, bannerUrl: null });
      expect(read(version1(null))).toMatchObject({ coverUrl: null, bannerUrl: null });
    });

    it('keeps every other field', () => {
      const converted = parseBackup(JSON.stringify(version1('https://images.igdb.com/x.jpg')));
      const expected = fullLibrary();
      expected.games[0] = { ...expected.games[0]!, coverUrl: 'https://images.igdb.com/x.jpg', bannerUrl: null };
      expected.games[2] = { ...expected.games[2]!, platformId: LIBRARY_IDS.pc };
      expect(converted).toEqual(expected);
    });

    it('still requires a platform, as version 1 did', () => {
      const file = version1(null);
      file.data.games[0].platformId = null;
      expect(refusal(file)).toContain('data.games.0.platformId');
    });
  });

  it.each([0, -1, 1.5, '1', null, undefined])('refuses the unknown version %j', (version) => {
    expect(refusal({ ...fileObject(), version })).toBe(`Unknown backup version: ${JSON.stringify(version)}`);
  });

  it.each([
    { name: 'a missing title', change: (file: any) => delete file.data.games[0].title, message: 'data.games.0.title' },
    { name: 'a missing list', change: (file: any) => delete file.data.genres, message: 'data.genres' },
    { name: 'a missing exportedAt', change: (file: any) => delete file.exportedAt, message: 'exportedAt' },
    { name: 'a wrong type', change: (file: any) => (file.data.games[1].owned = 'yes'), message: 'data.games.1.owned' },
    { name: 'an invalid date', change: (file: any) => (file.data.games[2].createdAt = 'yesterday'), message: 'data.games.2.createdAt' },
    { name: 'a missing archived flag', change: (file: any) => delete file.data.platforms[1].archived, message: 'data.platforms.1.archived' },
  ])('refuses $name, naming the field', ({ change, message }) => {
    const file = fileObject();
    change(file);
    expect(refusal(file)).toMatch(new RegExp(`^${message.replaceAll('.', '\\.')}: `));
  });

  it.each([
    { name: 'an unknown status', change: (file: any) => (file.data.games[0].status = 'En cours'), message: 'data.games.0 ("Elden Ring"): Invalid play status: En cours' },
    { name: 'a rating off the half-point grid', change: (file: any) => (file.data.games[0].rating = 7.3), message: 'data.games.0 ("Elden Ring"): ' },
    { name: 'an unknown game mode', change: (file: any) => (file.data.games[0].gameModes = ['mmo']), message: 'data.games.0 ("Elden Ring"): ' },
    { name: 'a ranked finished game', change: (file: any) => (file.data.games[1].manualRank = 2), message: 'data.games.1 ("Turrican"): A finished game is not ranked' },
    { name: 'a rank of 0', change: (file: any) => (file.data.games[2].manualRank = 0), message: 'data.games.2 ("Doom"): ' },
    { name: 'an empty label', change: (file: any) => (file.data.sources[0].label = '  '), message: 'data.sources.0: Label is required' },
    { name: 'an id that is not a UUID', change: (file: any) => (file.data.genres[0].id = 'rpg'), message: 'data.genres.0: Id must be a UUID v4, got rpg' },
  ])('refuses $name, naming the object', ({ change, message }) => {
    const file = fileObject();
    change(file);
    expect(refusal(file)).toContain(message);
  });
});
