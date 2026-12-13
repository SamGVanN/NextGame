/*
 * locale
 * The dictionary the interface uses. V1 is in English only; the choice of language planned after
 * V1 will happen here, and the components keep importing `t`.
 */

import type { Dictionary } from './Dictionary';
import { EN } from './en';

/** The texts of the interface in the current language */
const t: Dictionary = EN;

export { t };
