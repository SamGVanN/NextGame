/*
 * Test helper: a started application on the in-memory fakes, as composition-root.ts gives it to
 * the interface. The real use cases run; the fakes can be made to fail (failNext).
 * Not a spec file: shared by the presentation tests.
 */

import { createUseCases } from '../../application/createUseCases';
import type { Game } from '../../domain/entities/Game';
import type { StartedApplication } from '../../presentation/stores/appState.svelte';
import { createTestDependencies, type TestDependencies } from '../application/testDependencies';
import { FakeFileDialog } from '../fakes/FakeFileDialog';
import { FakeLinkOpener } from '../fakes/FakeLinkOpener';
import { MemoryLogger } from '../fakes/MemoryLogger';

/**
 * A started application and what the tests look into
 * @interface
 */
interface TestApplication {
  app: StartedApplication;
  deps: TestDependencies;
  logger: MemoryLogger;
  links: FakeLinkOpener;
  files: FakeFileDialog;
}

/** Version of the test application */
const TEST_VERSION = '1.2.3';

/** Data folder of the test application */
const TEST_DATA_FOLDER = 'C:\\Users\\me\\AppData\\Roaming\\com.nextgame.app';

/**
 * A started application on the given use cases, with fresh fakes for the rest
 * @param useCases The use cases
 */
function startedOn(useCases: StartedApplication['useCases']) {
  const logger = new MemoryLogger();
  const links = new FakeLinkOpener();
  const files = new FakeFileDialog();
  const app: StartedApplication = { useCases, logger, links, files, version: TEST_VERSION, dataFolder: TEST_DATA_FOLDER };
  return { app, logger, links, files };
}

/**
 * Starts the application on the fakes
 * @param games Games already stored
 */
function startTestApplication(games: readonly Game[] = []): TestApplication {
  const deps = createTestDependencies(games);
  return { ...startedOn(createUseCases(deps)), deps };
}

export { TEST_DATA_FOLDER, TEST_VERSION, startTestApplication, startedOn };
export type { TestApplication };
