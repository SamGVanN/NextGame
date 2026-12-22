/*
 * createUseCases
 * Binds every use case to its dependencies. The composition root (phase 06) calls it with the
 * real repositories, the clock and crypto.randomUUID; the interface only sees what it returns.
 */

import type { UseCaseDependencies } from './dependencies';
import { filterGames, searchGameLists } from './services/filterGames.service';
import { countMissing, sortRanking } from './services/sortRanking.service';
import { findSameGame } from '../domain/services/duplicateGame.service';
import { makeAddGame } from './use-cases/addGame.useCase';
import { makeApplyMetadata } from './use-cases/applyMetadata.useCase';
import { makeAddReferenceItem } from './use-cases/addReferenceItem.useCase';
import { makeArchiveReferenceItem, makeUnarchiveReferenceItem } from './use-cases/archiveReferenceItem.useCase';
import { makeDeleteGame } from './use-cases/deleteGame.useCase';
import { makeExportBackup } from './use-cases/exportBackup.useCase';
import { makeFillMissingMetadata } from './use-cases/fillMissingMetadata.useCase';
import { makeGetRanking } from './use-cases/getRanking.useCase';
import { makeImportBackup } from './use-cases/importBackup.useCase';
import { makeListAutoBackups } from './use-cases/listAutoBackups.useCase';
import { makeListGames } from './use-cases/listGames.useCase';
import { makeListReferenceItems } from './use-cases/listReferenceItems.useCase';
import { makeGetProviderSettings, makeSaveProviderSettings } from './use-cases/providerSettings.useCase';
import { makeMoveGame } from './use-cases/moveGame.useCase';
import { makeRenameReferenceItem } from './use-cases/renameReferenceItem.useCase';
import { makeReorderReferenceItems } from './use-cases/reorderReferenceItems.useCase';
import { makeRestoreAutoBackup } from './use-cases/restoreAutoBackup.useCase';
import { makeSearchIgdbMetadata, makeSearchMetadata } from './use-cases/searchMetadata.useCase';
import { makeSetOwned } from './use-cases/setOwned.useCase';
import { makeSetStatus } from './use-cases/setStatus.useCase';
import { makeTestProviderConnection } from './use-cases/testProviderConnection.useCase';
import { makeUpdateGame } from './use-cases/updateGame.useCase';
import {
  makeCheckForUpdate,
  makeGetUpdatePreferences,
  makeInstallUpdate,
  makeSaveUpdatePreferences,
} from './use-cases/updates.useCase';

/**
 * Builds the use cases of the application
 * @param deps Ports, clock and id generator
 */
function createUseCases(deps: UseCaseDependencies) {
  return {
    // Games
    addGame: makeAddGame(deps),
    updateGame: makeUpdateGame(deps),
    deleteGame: makeDeleteGame(deps),
    moveGame: makeMoveGame(deps),
    setOwned: makeSetOwned(deps),
    setStatus: makeSetStatus(deps),
    getRanking: makeGetRanking(deps),
    listGames: makeListGames(deps),
    // Pure: filters the output of getRanking, or of listGames by title
    filterGames,
    searchGameLists,
    // Pure: sorts the filtered view by a column, positions unchanged, and counts the games
    // without the value of that column
    sortRanking,
    countMissing,
    // Pure: the game already in the library under a title, RAWG id or IGDB id, which addGame,
    // updateGame and applyMetadata refuse
    findSameGame,
    // Platforms, sources, genres: no deletion, entries are archived
    listReferenceItems: makeListReferenceItems(deps),
    addReferenceItem: makeAddReferenceItem(deps),
    renameReferenceItem: makeRenameReferenceItem(deps),
    archiveReferenceItem: makeArchiveReferenceItem(deps),
    unarchiveReferenceItem: makeUnarchiveReferenceItem(deps),
    reorderReferenceItems: makeReorderReferenceItems(deps),
    // Backups: import and restore replace the whole library, after an automatic backup
    exportBackup: makeExportBackup(deps),
    importBackup: makeImportBackup(deps),
    listAutoBackups: makeListAutoBackups(deps),
    restoreAutoBackup: makeRestoreAutoBackup(deps),
    // Metadata: RAWG to find and add games, IGDB to complete one by hand; the user picks the result
    searchMetadata: makeSearchMetadata(deps),
    searchIgdbMetadata: makeSearchIgdbMetadata(deps),
    applyMetadata: makeApplyMetadata(deps),
    // Every game at once: empty fields only, from the result that designates the game
    fillMissingMetadata: makeFillMissingMetadata(deps),
    // Access to the APIs
    getProviderSettings: makeGetProviderSettings(deps),
    saveProviderSettings: makeSaveProviderSettings(deps),
    testProviderConnection: makeTestProviderConnection(deps),
    // Updates from the GitHub releases: installing one makes an automatic backup first
    checkForUpdate: makeCheckForUpdate(deps),
    installUpdate: makeInstallUpdate(deps),
    getUpdatePreferences: makeGetUpdatePreferences(deps),
    saveUpdatePreferences: makeSaveUpdatePreferences(deps),
  };
}

type UseCases = ReturnType<typeof createUseCases>;

export { createUseCases };
export type { UseCases };
