/*
 * Test helper: a started application on the in-memory fakes, as composition-root.ts gives it to
 * the interface. The real use cases run; the fakes can be made to fail (failNext).
 * Not a spec file: shared by the presentation tests.
 */

import { createUseCases } from '../../application/createUseCases';
import type { Game } from '../../domain/entities/Game';
import type { StartedApplication } from '../../presentation/stores/appState.svelte';
import { createTestDependencies, type TestDependencies } from '../application/testDependencies';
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
}

/**
 * Starts the application on the fakes
 * @param games Games already stored
 */
function startTestApplication(games: readonly Game[] = []): TestApplication {
  const deps = createTestDependencies(games);
  const logger = new MemoryLogger();
  const links = new FakeLinkOpener();
  return { app: { useCases: createUseCases(deps), logger, links }, deps, logger, links };
}

export { startTestApplication };
export type { TestApplication };
