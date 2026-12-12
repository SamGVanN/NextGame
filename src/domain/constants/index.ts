/*
 * Domain Constants
 * Numeric bounds shared by the domain value objects and entities.
 * Enumerations (statuses, modes, ...) live next to their value object.
 */

/** Maximum allowed value for a Metascore */
export const MAX_METASCORE = 100;

/** Minimum allowed value for a Metascore */
export const MIN_METASCORE = 0;

/** Minimum allowed value for a ManualRank */
export const MIN_MANUAL_RANK = 1;

/** Minimum allowed value for a PersonalRating */
export const MIN_PERSONAL_RATING = 0;

/** Maximum allowed value for a PersonalRating */
export const MAX_PERSONAL_RATING = 10;

/** A PersonalRating must be a multiple of this step (half points, as in the Excel workbook) */
export const PERSONAL_RATING_STEP = 0.5;

/** Minimum allowed value for a ReferenceItem sort order */
export const MIN_SORT_ORDER = 0;

/** Minimum allowed value for an external API identifier (RAWG, IGDB) */
export const MIN_EXTERNAL_ID = 1;
