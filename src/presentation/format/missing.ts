/*
 * missing
 * The fields of a game still to fill in (domain-model.md): the platform, and the source of an
 * owned game. A game of the wish list has no source: nothing is missing there.
 */

/** A field that the sheet and the cards point out while it is empty */
type MissingField = 'platform' | 'source';

/**
 * The fields of a game a card or a sheet points out
 * @param game Its possession, platform and source
 * @returns The missing fields, platform first
 */
function missingFields(game: { owned: boolean; platformId: string | null; sourceId: string | null }): MissingField[] {
  return [
    ...(game.platformId === null ? (['platform'] as const) : []),
    ...(game.owned && game.sourceId === null ? (['source'] as const) : []),
  ];
}

export { missingFields };
export type { MissingField };
