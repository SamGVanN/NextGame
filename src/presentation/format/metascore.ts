/*
 * metascore
 * The colour of a Metascore, as Metacritic shows it.
 */

/**
 * Tone of a Metascore: green from 75, yellow from 50, red below
 * @param score The Metascore, 0 to 100
 */
function metascoreTone(score: number): 'success' | 'warning' | 'danger' {
  if (score >= 75) return 'success';
  return score >= 50 ? 'warning' : 'danger';
}

export { metascoreTone };
