/*
 * FakeMetadataProvider
 * Test double of the GameMetadataProvider port: answers the candidates it was given, for every
 * title or for one title, records the searched titles, and can be made to fail.
 */

import type { GameMetadataProvider } from '../../domain/ports/GameMetadataProvider';
import type { MetadataProviderId } from '../../domain/types/GameMetadata';
import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';

/**
 * Metadata API that answers from memory
 */
class FakeMetadataProvider implements GameMetadataProvider {
  private failure: Error | null = null;
  private readonly byTitle = new Map<string, MetadataCandidate[] | Error>();
  /** Titles searched, in order */
  readonly searches: string[] = [];

  /**
   * @param id Which API it stands for
   * @param candidates What every search answers, unless a title has its own answer
   */
  constructor(
    readonly id: MetadataProviderId,
    private candidates: MetadataCandidate[] = []
  ) {}

  /** Changes what the next searches answer */
  willAnswer(candidates: MetadataCandidate[]): void {
    this.candidates = candidates;
  }

  /**
   * Gives one title its own answer: candidates, or an error to reject with at each search
   * @param title The exact title searched
   * @param answer What the search of this title gives
   */
  willAnswerFor(title: string, answer: MetadataCandidate[] | Error): void {
    this.byTitle.set(title, answer);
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
    const answer = this.byTitle.get(title) ?? this.candidates;
    if (answer instanceof Error) throw answer;
    return structuredClone(answer);
  }
}

export { FakeMetadataProvider };
