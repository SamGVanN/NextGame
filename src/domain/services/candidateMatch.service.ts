/*
 * Candidate match
 * When the code may pick a search result without asking the user (domain-model.md, « Règles
 * d'enrichissement des métadonnées »): only when exactly one candidate has the very title typed,
 * ignoring case, accents and punctuation. Otherwise the user chooses from the list.
 */

/**
 * A title reduced to what tells games apart: lower case, no accents, punctuation as spaces
 * @param title A title
 */
function comparableTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('fr')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * The candidate the code may pick on its own
 * @param title The title typed by the user
 * @param candidates The search results
 * @returns The only candidate whose title is the typed one, or null if there is none or several
 */
function findExactMatch<Candidate extends { title: string }>(
  title: string,
  candidates: readonly Candidate[]
): Candidate | null {
  const wanted = comparableTitle(title);
  if (wanted === '') return null;
  const matches = candidates.filter((candidate) => comparableTitle(candidate.title) === wanted);
  return matches.length === 1 ? matches[0]! : null;
}

export { comparableTitle, findExactMatch };
