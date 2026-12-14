/*
 * Backup file format
 * The single "nextgame-backup" format of docs/DEVELOPMENT/data-safety.md: writing, and reading
 * with a full validation. A file is accepted whole or refused whole, with a message that names
 * the problem; every object is rebuilt by the domain factories.
 */

import { z } from 'zod';
import { createGame, type Game } from '../../domain/entities/Game';
import { createReferenceItem, type ReferenceItem } from '../../domain/entities/ReferenceItem';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';
import { createGameMode } from '../../domain/value-objects/GameMode';
import { createManualRank } from '../../domain/value-objects/ManualRank';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createMinutes } from '../../domain/value-objects/Minutes';
import { createPersonalRating } from '../../domain/value-objects/PersonalRating';
import { createPlayStatus } from '../../domain/value-objects/PlayStatus';
import { createReleaseState } from '../../domain/value-objects/ReleaseState';
import { parseInput } from '../../application/dto/parseInput';

/** Value of the "format" field of every backup file */
const BACKUP_FORMAT = 'nextgame-backup';

/** Version of the format written by this version of NextGame; raised at each format change */
const BACKUP_VERSION = 2;

/**
 * Start of the images of RAWG. Before version 2 a single coverUrl held either image: the
 * landscape one of RAWG goes to the banner. The database has no such migration: its migration 1
 * already has both columns, and a library of before goes through an export and an import.
 */
const RAWG_IMAGE_PREFIX = 'https://media.rawg.io/';

const isoDateTimeSchema = z.iso.datetime();

const referenceItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  archived: z.boolean(),
  sortOrder: z.number(),
});

/** A game as written in a file of version 1: one image, a platform always set */
const gameSchemaV1 = z.object({
  id: z.string(),
  title: z.string(),
  owned: z.boolean(),
  manualRank: z.number().nullable(),
  platformId: z.string(),
  sourceId: z.string().nullable(),
  genreIds: z.array(z.string()),
  gameModes: z.array(z.string()),
  status: z.string(),
  releaseState: z.string(),
  metascore: z.number().nullable(),
  hltbMain: z.number().nullable(),
  hltbMainExtra: z.number().nullable(),
  hltbCompletionist: z.number().nullable(),
  rating: z.number().nullable(),
  timePlayed: z.number().nullable(),
  notes: z.string(),
  coverUrl: z.string().nullable(),
  releaseDate: z.string().nullable(),
  rawgId: z.number().nullable(),
  igdbId: z.number().nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

/** A game as written in the file: the fields of domain-model.md, dates in ISO 8601 */
const gameSchema = gameSchemaV1.extend({
  platformId: z.string().nullable(),
  bannerUrl: z.string().nullable(),
});

/**
 * The whole file, for one shape of game
 * @param version The version of the format
 * @param game The shape of a game in this version
 */
function fileSchema<Game extends z.ZodType>(version: number, game: Game) {
  return z.object({
    format: z.literal(BACKUP_FORMAT),
    version: z.literal(version),
    exportedAt: isoDateTimeSchema,
    appVersion: z.string(),
    data: z.object({
      platforms: z.array(referenceItemSchema),
      sources: z.array(referenceItemSchema),
      genres: z.array(referenceItemSchema),
      games: z.array(game),
    }),
  });
}

/** Version 2 of the format, written by this version */
const backupSchema = fileSchema(BACKUP_VERSION, gameSchema);

/** Version 1 of the format, read and converted */
const backupSchemaV1 = fileSchema(1, gameSchemaV1);

type BackupFileContent = z.input<typeof backupSchema>;

type BackupData = z.output<typeof backupSchema>['data'];

/**
 * Converts the data of a file of version 1: the image of RAWG becomes the banner, any other
 * image stays the cover
 * @param data The data as read in version 1
 * @returns The same data in version 2
 */
function upgradeFromV1(data: z.output<typeof backupSchemaV1>['data']): BackupData {
  return {
    ...data,
    games: data.games.map((game) => {
      const isBanner = game.coverUrl?.startsWith(RAWG_IMAGE_PREFIX) ?? false;
      return { ...game, coverUrl: isBanner ? null : game.coverUrl, bannerUrl: isBanner ? game.coverUrl : null };
    }),
  };
}

/**
 * Writes a snapshot in the backup format
 * @param snapshot The data to save
 * @param meta Version of the application and time of the export
 * @returns The content of the file, indented JSON
 */
function serializeBackup(snapshot: DataSnapshot, meta: { appVersion: string; exportedAt: Date }): string {
  const content: BackupFileContent = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: meta.exportedAt.toISOString(),
    appVersion: meta.appVersion,
    data: {
      platforms: snapshot.platforms,
      sources: snapshot.sources,
      genres: snapshot.genres,
      games: snapshot.games.map((game) => ({
        ...game,
        createdAt: game.createdAt.toISOString(),
        updatedAt: game.updatedAt.toISOString(),
      })),
    },
  };
  return JSON.stringify(content, null, 2);
}

/**
 * Checks the format and version fields before anything else, so that a file of another kind
 * or of a newer NextGame gets a message about that rather than about its fields
 * @returns The version of the file, one this version can read
 * @throws {ValidationError} If the file is not a backup this version can read
 */
function readableVersion(raw: unknown): number {
  const header = typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  if (header.format !== BACKUP_FORMAT) {
    throw new ValidationError(`This file is not a NextGame backup: "format" must be "${BACKUP_FORMAT}"`);
  }
  const version = header.version;
  if (typeof version === 'number' && Number.isInteger(version) && version > BACKUP_VERSION) {
    throw new ValidationError(
      `This file comes from a newer version of NextGame (backup version ${version}, this version reads up to ${BACKUP_VERSION})`
    );
  }
  // Older versions are converted by parseBackup(), one tested function per version
  if (version !== 1 && version !== BACKUP_VERSION) {
    throw new ValidationError(`Unknown backup version: ${JSON.stringify(version)}`);
  }
  return version;
}

/**
 * Builds one object of the file with its factory, naming the object when it is refused
 * @throws {ValidationError} With the place of the object in the file and the reason
 */
function convert<T>(place: string, build: () => T): T {
  try {
    return build();
  } catch (error) {
    // The factories only throw ValidationError
    throw new ValidationError(`${place}: ${(error as ValidationError).message}`);
  }
}

/**
 * Rebuilds the entries of a list through the domain factory
 */
function toItems(list: string, items: readonly z.output<typeof referenceItemSchema>[]): ReferenceItem[] {
  return items.map((item, index) => convert(`data.${list}.${index}`, () => createReferenceItem(item)));
}

/**
 * Rebuilds a game through the domain factories
 */
function toGame(game: z.output<typeof gameSchema>, index: number): Game {
  return convert(`data.games.${index} ("${game.title}")`, () =>
    createGame({
      ...game,
      manualRank: game.manualRank === null ? null : createManualRank(game.manualRank),
      gameModes: game.gameModes.map(createGameMode),
      status: createPlayStatus(game.status),
      releaseState: createReleaseState(game.releaseState),
      metascore: createMetascore(game.metascore),
      hltbMain: createMinutes(game.hltbMain),
      hltbMainExtra: createMinutes(game.hltbMainExtra),
      hltbCompletionist: createMinutes(game.hltbCompletionist),
      rating: createPersonalRating(game.rating),
      timePlayed: createMinutes(game.timePlayed),
      createdAt: new Date(game.createdAt),
      updatedAt: new Date(game.updatedAt),
    })
  );
}

/**
 * Reads the content of a backup file. The rules that span several objects (references, unique
 * labels, contiguous ranks) are checked afterwards by assertConsistentSnapshot().
 * @param text The content of the file
 * @returns The data, every object built by the domain factories
 * @throws {ValidationError} On the first problem: broken JSON, other format, unknown version,
 *   missing or invalid field, object refused by the domain. A file of version 1 is converted.
 */
function parseBackup(text: string): DataSnapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    // JSON.parse only throws SyntaxError
    throw new ValidationError(`The file is not valid JSON: ${(error as SyntaxError).message}`);
  }
  const data =
    readableVersion(raw) === 1 ? upgradeFromV1(parseInput(backupSchemaV1, raw).data) : parseInput(backupSchema, raw).data;
  return {
    platforms: toItems('platforms', data.platforms),
    sources: toItems('sources', data.sources),
    genres: toItems('genres', data.genres),
    games: data.games.map(toGame),
  };
}

export { BACKUP_FORMAT, BACKUP_VERSION, RAWG_IMAGE_PREFIX, parseBackup, serializeBackup };
