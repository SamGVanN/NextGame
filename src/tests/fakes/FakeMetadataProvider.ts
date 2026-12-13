/*
 * FakeMetadataProvider
 * Test double of the GameMetadataProvider port: answers the candidates it was given, records
 * the searched titles, and can be made to fail.
 */

import type { GameMetadataProvider } from '../../domain/ports/GameMetadataProvider';
import type { MetadataProviderId } from '../../domain/types/GameMetadata';
import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';

/**
 * Metadata API that answers from memory
 */
class FakeMetadataProvider implements GameMetadataProvider {
  private failure: Error | null = null;
  /** Titles searched, in order */
  readonly searches: string[] = [];

  /**
   * @param id Which API it stands for
   * @param candidates What every search answers
   */
  constructor(
    readonly id: MetadataProviderId,
    private candidates: MetadataCandidate[] = []
  ) {}

  /** Changes what the next searches answer */
  willAnswer(candidates: MetadataCandidate[]): void {
    this.candidates = candidates;
  }

  /** Makes the next search reject with this error */
  failNext(error: Error): void {
    this.failure = error;
  }

  async search(title: string): Promise<MetadataCandidate[]> {
    this.searches.push(title);
    const failure = this.failure;
    this.failure = null;
    if (failure !== null) throw failure;
    return structuredClone(this.candidates);
  }
}

export { FakeMetadataProvider };
