/*
 * InMemoryDataSnapshotRepository
 * Test double of the DataSnapshotRepository port, on top of the in-memory repositories so that
 * the other use cases see what an import wrote. replaceAll is all or nothing and can fail.
 */

import type { DataSnapshotRepository } from '../../domain/ports/DataSnapshotRepository';
import type { DataSnapshot } from '../../domain/types/DataSnapshot';
import type { InMemoryGameRepository } from './InMemoryGameRepository';
import type { InMemoryReferenceListRepository } from './InMemoryReferenceListRepository';

/**
 * DataSnapshotRepository over the four in-memory repositories
 */
class InMemoryDataSnapshotRepository implements DataSnapshotRepository {
  private failure: Error | null = null;

  constructor(
    private readonly repositories: {
      games: InMemoryGameRepository;
      platforms: InMemoryReferenceListRepository;
      sources: InMemoryReferenceListRepository;
      genres: InMemoryReferenceListRepository;
    }
  ) {}

  /**
   * Makes the next replaceAll reject without changing anything
   * @param error The error to reject with
   */
  failNextReplace(error: Error = new Error('Simulated replaceAll failure')): void {
    this.failure = error;
  }

  async readAll(): Promise<DataSnapshot> {
    const all = { includeArchived: true };
    return {
      platforms: await this.repositories.platforms.findAll(all),
      sources: await this.repositories.sources.findAll(all),
      genres: await this.repositories.genres.findAll(all),
      games: await this.repositories.games.findAll(),
    };
  }

  async replaceAll(snapshot: DataSnapshot): Promise<void> {
    if (this.failure !== null) {
      const error = this.failure;
      this.failure = null;
      throw error;
    }
    this.repositories.platforms.reset(snapshot.platforms);
    this.repositories.sources.reset(snapshot.sources);
    this.repositories.genres.reset(snapshot.genres);
    this.repositories.games.reset(snapshot.games);
  }
}

export { InMemoryDataSnapshotRepository };
