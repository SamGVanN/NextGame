/*
 * InMemoryGameRepository
 * Test double of the GameRepository port: the games live in a Map. Writes are all or nothing,
 * as the port requires, and a write can be made to fail to test the error paths of use cases.
 */

import type { Game } from '../../domain/entities/Game';
import type { GameRepository } from '../../domain/ports/GameRepository';

/** Write methods that failNext() can make fail */
type GameWrite = 'save' | 'saveAll' | 'delete';

/**
 * GameRepository kept in memory. Games are copied in and out, so a use case cannot change the
 * stored games without going through the port.
 */
class InMemoryGameRepository implements GameRepository {
  private readonly games = new Map<string, Game>();
  private readonly failures = new Map<GameWrite, Error>();

  /**
   * @param initial Games already stored
   */
  constructor(initial: readonly Game[] = []) {
    for (const game of initial) this.games.set(game.id, structuredClone(game));
  }

  /**
   * Makes the next call of a write method reject without changing anything
   * @param method The write method
   * @param error The error to reject with
   */
  failNext(method: GameWrite, error: Error = new Error(`Simulated ${method} failure`)): void {
    this.failures.set(method, error);
  }

  /** Every stored game, in insertion order: a direct look at the storage for assertions */
  all(): Game[] {
    return [...this.games.values()].map((game) => structuredClone(game));
  }

  async findAll(): Promise<Game[]> {
    return this.all();
  }

  async findById(id: string): Promise<Game | null> {
    const game = this.games.get(id);
    return game === undefined ? null : structuredClone(game);
  }

  async save(game: Game): Promise<void> {
    this.throwIfFailing('save');
    this.games.set(game.id, structuredClone(game));
  }

  async saveAll(games: readonly Game[]): Promise<void> {
    this.throwIfFailing('saveAll');
    for (const game of games) this.games.set(game.id, structuredClone(game));
  }

  async delete(id: string): Promise<void> {
    this.throwIfFailing('delete');
    this.games.delete(id);
  }

  /**
   * Replaces every stored game, outside the port: used by InMemoryDataSnapshotRepository
   * @param games The new content
   */
  reset(games: readonly Game[]): void {
    this.games.clear();
    for (const game of games) this.games.set(game.id, structuredClone(game));
  }

  /**
   * Throws the error planned by failNext() for this method, once
   */
  private throwIfFailing(method: GameWrite): void {
    const error = this.failures.get(method);
    if (error === undefined) return;
    this.failures.delete(method);
    throw error;
  }
}

export { InMemoryGameRepository };
