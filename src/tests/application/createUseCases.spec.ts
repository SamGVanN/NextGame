/*
 * createUseCases tests: every use case is bound to the same dependencies
 */

import { describe, it, expect } from 'vitest';
import { createUseCases } from '../../application/createUseCases';
import { PLATFORM_PC } from '../domain/gameFactory';
import { createTestDependencies, generatedId } from './testDependencies';

describe('createUseCases', () => {
  it('returns the use cases of the PRDs, and none that deletes a list entry', () => {
    const names = Object.keys(createUseCases(createTestDependencies())).sort();
    expect(names).toEqual([
      'addGame',
      'addReferenceItem',
      'applyMetadata',
      'archiveReferenceItem',
      'checkForUpdate',
      'countMissing',
      'deleteGame',
      'exportBackup',
      'fillMissingMetadata',
      'filterGames',
      'findSameGame',
      'getProviderSettings',
      'getRanking',
      'getUpdatePreferences',
      'importBackup',
      'installUpdate',
      'listAutoBackups',
      'listGames',
      'listReferenceItems',
      'moveGame',
      'renameReferenceItem',
      'reorderReferenceItems',
      'restoreAutoBackup',
      'saveProviderSettings',
      'saveUpdatePreferences',
      'searchGameLists',
      'searchIgdbMetadata',
      'searchMetadata',
      'setOwned',
      'setStatus',
      'sortRanking',
      'testProviderConnection',
      'unarchiveReferenceItem',
      'updateGame',
    ]);
  });

  it('shares the repositories between use cases', async () => {
    const useCases = createUseCases(createTestDependencies());
    await useCases.addGame({
      title: 'Hades', owned: true, platformId: PLATFORM_PC, status: 'todo', releaseState: 'released',
    });
    const ranking = useCases.filterGames(await useCases.getRanking({ showFinished: false }), { title: 'had' });
    expect(ranking.ranked.map((entry) => [entry.game.id, entry.position])).toEqual([[generatedId(1), 1]]);
    expect((await useCases.listGames()).owned.ranked).toHaveLength(1);
  });
});
