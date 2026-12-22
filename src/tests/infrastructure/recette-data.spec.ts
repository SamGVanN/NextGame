/*
 * The test data of the phase 09 acceptance (docs/PRD/phase-09-recette/recette-20-jeux.json) stay a valid
 * backup file: the owner imports it to try the application on a known library.
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { createUseCases } from '../../application/createUseCases';
import type { GameFilter } from '../../application/dto/gameFilter.dto';
import { parseBackup } from '../../infrastructure/backup/backupSchema';
import { createTestDependencies } from '../application/testDependencies';

const FILE = new URL('../../../docs/PRD/phase-09-recette/recette-20-jeux.json', import.meta.url);

/** The data, read as an import reads them */
function read() {
  return parseBackup(readFileSync(FILE, 'utf8'));
}

describe('acceptance data', () => {
  const label = (list: 'platforms' | 'genres', id: string) => read()[list].find((item) => item.id === id);

  it('is a backup file that NextGame imports, with twenty games', () => {
    expect(read().games).toHaveLength(20);
  });

  it('has an archived platform and an archived genre still used by a game', () => {
    const snapshot = read();
    const halo = snapshot.games.find((game) => game.title === 'Halo Infinite');
    const l4d2 = snapshot.games.find((game) => game.title === 'Left 4 Dead 2');
    expect(label('platforms', halo?.platformId ?? '')).toMatchObject({ label: 'Xbox', archived: true });
    expect(l4d2?.genreIds.map((id) => label('genres', id)?.label)).toContain('Zombies');
    expect(snapshot.genres.find((genre) => genre.label === 'Zombies')?.archived).toBe(true);
  });

  it('has finished and abandoned games in both lists', () => {
    const finished = read().games.filter((game) => game.manualRank === null);
    expect(finished.map((game) => [game.title, game.owned])).toEqual([
      ['Portal 2', true],
      ['The Witcher 3', true],
      ['Anthem', true],
      ['Cyberpunk 2077', false],
    ]);
  });
});

describe('expected results of the acceptance guide (R07-0 and R07-4)', () => {
  const snapshot = read();
  const useCases = createUseCases(createTestDependencies(snapshot.games));
  const id = (list: 'platforms' | 'sources' | 'genres', label: string) => {
    const found = snapshot[list].find((item) => item.label === label);
    if (found === undefined) throw new Error(`No ${label} in ${list}`);
    return found.id;
  };

  /** "position/filtered position title" of each ranked game kept by the filter */
  async function view(filter: GameFilter): Promise<string[]> {
    const filtered = useCases.filterGames(await useCases.getRanking({ showFinished: true }), filter);
    return filtered.ranked.map((entry) => `${entry.position}/${entry.filteredPosition} ${entry.game.title}`);
  }

  it('ranks the sixteen games as R07-0 says', async () => {
    const ranking = await useCases.getRanking({ showFinished: false });
    expect(ranking.ranked.map((entry) => entry.game.title)).toEqual([
      'Hades',
      'Celeste',
      'Hollow Knight: Silksong',
      'Disco Elysium',
      'Divinity: Original Sin 2',
      "Baldur's Gate 3",
      'Satisfactory',
      'Return of the Obra Dinn',
      'Outer Wilds',
      'Halo Infinite',
      'It Takes Two',
      'Factorio',
      'Dead Cells',
      'Planet Zoo',
      'Left 4 Dead 2',
      'Starfield',
    ]);
  });

  it('gives the results of the filters table of R07-4', async () => {
    expect(await view({ sourceIds: [id('sources', 'Steam')] })).toEqual([
      '1/1 Hades',
      '5/2 Divinity: Original Sin 2',
      '8/3 Return of the Obra Dinn',
    ]);
    expect(await view({ sourceIds: [null] })).toEqual([
      '3/1 Hollow Knight: Silksong',
      "6/2 Baldur's Gate 3",
      '9/3 Outer Wilds',
      '10/4 Halo Infinite',
      '12/5 Factorio',
      '13/6 Dead Cells',
      '14/7 Planet Zoo',
      '15/8 Left 4 Dead 2',
      '16/9 Starfield',
    ]);
    expect(await view({ statuses: ['later'] })).toEqual(['8/1 Return of the Obra Dinn', '16/2 Starfield']);
    expect(await view({ releaseStates: ['early_access'] })).toEqual(['7/1 Satisfactory']);
    expect(await view({ releaseStates: ['demo'] })).toEqual(['14/1 Planet Zoo']);
    expect(await view({ platformIds: [id('platforms', 'Switch')] })).toEqual([
      '2/1 Celeste',
      '3/2 Hollow Knight: Silksong',
      '13/3 Dead Cells',
    ]);
    expect(await view({ platformIds: [id('platforms', 'Xbox')] })).toEqual(['10/1 Halo Infinite']);
    expect(await view({ metascoreMin: 90 })).toEqual([
      '1/1 Hades',
      '2/2 Celeste',
      '4/3 Disco Elysium',
      '5/4 Divinity: Original Sin 2',
      "6/5 Baldur's Gate 3",
      '12/6 Factorio',
    ]);
    expect(await view({ metascoreMax: 85 })).toEqual(['9/1 Outer Wilds', '14/2 Planet Zoo', '16/3 Starfield']);
    expect(await view({ gameModes: ['coop'] })).toEqual([
      '5/1 Divinity: Original Sin 2',
      "6/2 Baldur's Gate 3",
      '7/3 Satisfactory',
      '11/4 It Takes Two',
      '12/5 Factorio',
      '15/6 Left 4 Dead 2',
    ]);
    expect(await view({ genreIds: [id('genres', 'Gestion')] })).toEqual(['7/1 Satisfactory', '12/2 Factorio', '14/3 Planet Zoo']);
    expect(await view({ genreIds: [id('genres', 'Zombies')] })).toEqual(['15/1 Left 4 Dead 2']);
    expect(await view({ title: 'DI' })).toEqual([
      '4/1 Disco Elysium',
      '5/2 Divinity: Original Sin 2',
      '8/3 Return of the Obra Dinn',
    ]);
    expect(
      await view({ platformIds: [id('platforms', 'PC')], genreIds: [id('genres', 'RPG')], metascoreMin: 90 })
    ).toEqual(['4/1 Disco Elysium', '5/2 Divinity: Original Sin 2', "6/3 Baldur's Gate 3"]);
  });

  it('shows Portal 2 among the finished games of Steam', async () => {
    const filtered = useCases.filterGames(await useCases.getRanking({ showFinished: true }), {
      sourceIds: [id('sources', 'Steam')],
    });
    expect(filtered.finished.map((game) => game.title)).toEqual(['Portal 2']);
  });
});
