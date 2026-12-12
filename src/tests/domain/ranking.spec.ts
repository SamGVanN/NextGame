/*
 * Ranking Service Tests
 * Tests for the ranking service functionality
 */

import { describe, it, expect } from 'vitest';
import { rankGames } from '../../domain/services/ranking.service';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createMinutes } from '../../domain/value-objects/Minutes';
import { ValidationError } from '../../domain/errors/ValidationError';
import type { Game } from '../../domain/entities/Game';
import { makeGame as makeValidGame, rank } from './gameFactory';

/**
 * Readable fixed UUID v4 for test game n (1-9)
 * @param n Game number
 */
function id(n: number): string {
  return `00000000-0000-4000-8000-00000000000${n}`;
}

// Same defaults as the shared factory, with a stable id so that results can be compared
function makeGame(overrides: Parameters<typeof makeValidGame>[0] = {}) {
  return makeValidGame({ id: id(1), ...overrides });
}

describe('rankGames', () => {
  describe('Basic ranking algorithm', () => {
    it('sorts by finalScore ascending', () => {
      const game1 = makeGame({ id: id(1), manualRank: rank(3), owned: true });   // score 3
      const game2 = makeGame({ id: id(2), manualRank: rank(1), owned: true });   // score 1
      const game3 = makeGame({ id: id(3), manualRank: rank(2), owned: true });   // score 2
      
      const result = rankGames([game1, game2, game3]);
      
      expect(result[0].finalScore).toBe(1);
      expect(result[0].game.id).toBe(id(2));
      expect(result[1].finalScore).toBe(2);
      expect(result[1].game.id).toBe(id(3));
      expect(result[2].finalScore).toBe(3);
      expect(result[2].game.id).toBe(id(1));
    });

    it('calculates finalScore correctly for owned games', () => {
      const game = makeGame({ manualRank: rank(5), owned: true });
      const result = rankGames([game]);
      expect(result[0].finalScore).toBe(5); // 5 * 1 = 5
    });

    it('calculates finalScore correctly for unowned games', () => {
      const game = makeGame({ manualRank: rank(5), owned: false });
      const result = rankGames([game]);
      expect(result[0].finalScore).toBe(10); // 5 * 2 = 10
    });
  });

  describe('Example of ranking-rules.md', () => {
    it('ranks A, B, C, E, D', () => {
      const games = [
        makeGame({ id: id(4), title: 'D', owned: false, manualRank: rank(2) }), // score 4
        makeGame({ id: id(5), title: 'E', owned: true, manualRank: rank(3) }), // score 3
        makeGame({ id: id(3), title: 'C', owned: false, manualRank: rank(1) }), // score 2
        makeGame({ id: id(2), title: 'B', owned: true, manualRank: rank(2) }), // score 2
        makeGame({ id: id(1), title: 'A', owned: true, manualRank: rank(1) }), // score 1
      ];

      const result = rankGames(games);

      expect(result.map((entry) => entry.game.title)).toEqual(['A', 'B', 'C', 'E', 'D']);
      expect(result.map((entry) => entry.finalScore)).toEqual([1, 2, 2, 3, 4]);
      expect(result.map((entry) => entry.position)).toEqual([1, 2, 3, 4, 5]);
    });
  });

  describe('Rankable games only', () => {
    it.each(['finished', 'abandoned'] as const)('leaves %s games out of the result', (status) => {
      const ranked = makeGame({ id: id(1), manualRank: rank(2) });
      const done = makeGame({ id: id(2), status, manualRank: null });

      const result = rankGames([done, ranked]);

      expect(result.map((entry) => entry.game.id)).toEqual([id(1)]);
      expect(result[0].position).toBe(1);
    });

    it.each(['todo', 'started', 'playing', 'later'] as const)('ranks %s games', (status) => {
      expect(rankGames([makeGame({ status })])).toHaveLength(1);
    });

    it('returns an empty result when every game is finished or abandoned', () => {
      const games = [
        makeGame({ id: id(1), status: 'finished', manualRank: null }),
        makeGame({ id: id(2), status: 'abandoned', manualRank: null }),
      ];
      expect(rankGames(games)).toEqual([]);
    });

    it('throws on a rankable game without rank instead of ignoring it', () => {
      const corrupted: Game = { ...makeGame(), manualRank: null };
      expect(() => rankGames([corrupted])).toThrow(ValidationError);
    });
  });

  describe('Tie-breaking rules', () => {
    it('prioritizes owned games over unowned when scores are equal', () => {
      const owned = makeGame({ id: id(1), manualRank: rank(2), owned: true });    // score 2
      const unowned = makeGame({ id: id(2), manualRank: rank(1), owned: false }); // score 2
      
      const result = rankGames([unowned, owned]);
      
      expect(result[0].game.owned).toBe(true);
      expect(result[0].game.id).toBe(id(1));
      expect(result[1].game.owned).toBe(false);
      expect(result[1].game.id).toBe(id(2));
    });

    it('sorts alphabetically by title when score and owned status are equal', () => {
      const gameA = makeGame({ id: id(1), title: 'Zelda', manualRank: rank(1), owned: true });
      const gameB = makeGame({ id: id(2), title: 'Mario', manualRank: rank(1), owned: true });
      const gameC = makeGame({ id: id(3), title: 'Sonic', manualRank: rank(1), owned: true });
      
      const result = rankGames([gameC, gameA, gameB]);
      
      expect(result[0].game.title).toBe('Mario');
      expect(result[1].game.title).toBe('Sonic');
      expect(result[2].game.title).toBe('Zelda');
    });

    it('applies full tie-breaking: score -> owned -> title', () => {
      const game1 = makeGame({ id: id(1), title: 'B Game', manualRank: rank(2), owned: false }); // score 4
      const game2 = makeGame({ id: id(2), title: 'A Game', manualRank: rank(2), owned: false }); // score 4
      const game3 = makeGame({ id: id(3), title: 'C Game', manualRank: rank(1), owned: false }); // score 2
      const game4 = makeGame({ id: id(4), title: 'A Game', manualRank: rank(1), owned: true });  // score 1
      
      const result = rankGames([game1, game2, game3, game4]);
      
      expect(result[0].game.id).toBe(id(4)); // score 1
      expect(result[1].game.id).toBe(id(3)); // score 2
      expect(result[2].game.id).toBe(id(2)); // score 4, title A
      expect(result[3].game.id).toBe(id(1)); // score 4, title B
    });
  });

  describe('Edge cases', () => {
    it('handles empty array', () => {
      const result = rankGames([]);
      expect(result).toEqual([]);
    });

    it('handles single game', () => {
      const game = makeGame();
      const result = rankGames([game]);
      expect(result).toHaveLength(1);
      expect(result[0].position).toBe(1);
      expect(result[0].game.id).toBe(game.id);
    });

    it('handles all games with same score', () => {
      const game1 = makeGame({ id: id(1), title: 'C', manualRank: rank(1), owned: true });
      const game2 = makeGame({ id: id(2), title: 'B', manualRank: rank(1), owned: true });
      const game3 = makeGame({ id: id(3), title: 'A', manualRank: rank(1), owned: true });
      
      const result = rankGames([game3, game1, game2]);
      
      expect(result[0].game.title).toBe('A');
      expect(result[1].game.title).toBe('B');
      expect(result[2].game.title).toBe('C');
      expect(result[0].position).toBe(1);
      expect(result[1].position).toBe(2);
      expect(result[2].position).toBe(3);
    });

    it('handles games with null metascore and hltb', () => {
      const game1 = makeGame({ 
        id: id(1), 
        metascore: null, 
        hltbMain: null, 
        hltbCompletionist: null,
        manualRank: rank(1), 
        owned: true 
      });
      const game2 = makeGame({ 
        id: id(2), 
        metascore: createMetascore(85), 
        hltbMain: createMinutes(20),
        hltbCompletionist: createMinutes(40),
        manualRank: rank(2), 
        owned: true 
      });
      
      const result = rankGames([game2, game1]);
      
      expect(result[0].game.id).toBe(id(1));
      expect(result[1].game.id).toBe(id(2));
    });
  });

  describe('Position assignment', () => {
    it('assigns correct positions', () => {
      const game1 = makeGame({ id: id(1), manualRank: rank(3), owned: true });
      const game2 = makeGame({ id: id(2), manualRank: rank(1), owned: true });
      const game3 = makeGame({ id: id(3), manualRank: rank(2), owned: true });
      
      const result = rankGames([game1, game2, game3]);
      
      expect(result[0].position).toBe(1);
      expect(result[1].position).toBe(2);
      expect(result[2].position).toBe(3);
    });

    it('assigns positions correctly with ties', () => {
      const game1 = makeGame({ id: id(1), manualRank: rank(1), owned: true });
      const game2 = makeGame({ id: id(2), manualRank: rank(1), owned: true });
      
      const result = rankGames([game1, game2]);
      
      expect(result[0].position).toBe(1);
      expect(result[1].position).toBe(2);
    });
  });

  describe('Pure function behavior', () => {
    it('returns same output for same input', () => {
      const games = [
        makeGame({ id: id(1), manualRank: rank(2), owned: true }),
        makeGame({ id: id(2), manualRank: rank(1), owned: false }),
      ];
      
      const result1 = rankGames(games);
      const result2 = rankGames(games);
      
      expect(result1).toEqual(result2);
    });

    it('does not modify the games themselves', () => {
      const games = [
        makeGame({ id: id(1), manualRank: rank(2), owned: false }),
        makeGame({ id: id(2), status: 'finished', manualRank: null }),
      ];
      const snapshot = structuredClone(games);

      rankGames(games);

      expect(games).toEqual(snapshot);
    });

    it('does not mutate input array', () => {
      const games = [
        makeGame({ id: id(1), manualRank: rank(2), owned: true }),
        makeGame({ id: id(2), manualRank: rank(1), owned: true }),
      ];
      
      const originalOrder = [games[0].id, games[1].id];
      rankGames(games);
      
      expect([games[0].id, games[1].id]).toEqual(originalOrder);
    });
  });
});