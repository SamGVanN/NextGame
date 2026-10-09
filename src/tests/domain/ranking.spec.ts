/*
 * Ranking Service Tests
 * Tests for the ranking service functionality
 */

import { describe, it, expect } from 'vitest';
import { rankGames } from '../../domain/services/ranking.service';
import { createGame } from '../../domain/entities/Game';
import { createManualRank } from '../../domain/value-objects/ManualRank';
import { createPlatform } from '../../domain/value-objects/Platform';
import { createGenre } from '../../domain/value-objects/Genre';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createHLTB } from '../../domain/value-objects/HLTB';

// Helper function to create test games
function makeGame(overrides: Partial<Parameters<typeof createGame>[0]> = {}) {
  const defaultParams = {
    id: '1',
    title: 'Test Game',
    owned: true,
    manualRank: createManualRank(1),
    platform: createPlatform('PC'),
    genres: [createGenre('Action')],
    metascore: null,
    hltbMain: null,
    hltbCompletionist: null,
    notes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  return createGame({ ...defaultParams, ...overrides });
}

describe('rankGames', () => {
  describe('Basic ranking algorithm', () => {
    it('sorts by finalScore ascending', () => {
      const game1 = makeGame({ id: '1', manualRank: createManualRank(3), owned: true });   // score 3
      const game2 = makeGame({ id: '2', manualRank: createManualRank(1), owned: true });   // score 1
      const game3 = makeGame({ id: '3', manualRank: createManualRank(2), owned: true });   // score 2
      
      const result = rankGames([game1, game2, game3]);
      
      expect(result[0].finalScore).toBe(1);
      expect(result[0].game.id).toBe('2');
      expect(result[1].finalScore).toBe(2);
      expect(result[1].game.id).toBe('3');
      expect(result[2].finalScore).toBe(3);
      expect(result[2].game.id).toBe('1');
    });

    it('calculates finalScore correctly for owned games', () => {
      const game = makeGame({ manualRank: createManualRank(5), owned: true });
      const result = rankGames([game]);
      expect(result[0].finalScore).toBe(5); // 5 * 1 = 5
    });

    it('calculates finalScore correctly for unowned games', () => {
      const game = makeGame({ manualRank: createManualRank(5), owned: false });
      const result = rankGames([game]);
      expect(result[0].finalScore).toBe(10); // 5 * 2 = 10
    });
  });

  describe('Tie-breaking rules', () => {
    it('prioritizes owned games over unowned when scores are equal', () => {
      const owned = makeGame({ id: '1', manualRank: createManualRank(2), owned: true });    // score 2
      const unowned = makeGame({ id: '2', manualRank: createManualRank(1), owned: false }); // score 2
      
      const result = rankGames([unowned, owned]);
      
      expect(result[0].game.owned).toBe(true);
      expect(result[0].game.id).toBe('1');
      expect(result[1].game.owned).toBe(false);
      expect(result[1].game.id).toBe('2');
    });

    it('sorts alphabetically by title when score and owned status are equal', () => {
      const gameA = makeGame({ id: '1', title: 'Zelda', manualRank: createManualRank(1), owned: true });
      const gameB = makeGame({ id: '2', title: 'Mario', manualRank: createManualRank(1), owned: true });
      const gameC = makeGame({ id: '3', title: 'Sonic', manualRank: createManualRank(1), owned: true });
      
      const result = rankGames([gameC, gameA, gameB]);
      
      expect(result[0].game.title).toBe('Mario');
      expect(result[1].game.title).toBe('Sonic');
      expect(result[2].game.title).toBe('Zelda');
    });

    it('applies full tie-breaking: score -> owned -> title', () => {
      const game1 = makeGame({ id: '1', title: 'B Game', manualRank: createManualRank(2), owned: false }); // score 4
      const game2 = makeGame({ id: '2', title: 'A Game', manualRank: createManualRank(2), owned: false }); // score 4
      const game3 = makeGame({ id: '3', title: 'C Game', manualRank: createManualRank(1), owned: false }); // score 2
      const game4 = makeGame({ id: '4', title: 'A Game', manualRank: createManualRank(1), owned: true });  // score 1
      
      const result = rankGames([game1, game2, game3, game4]);
      
      expect(result[0].game.id).toBe('4'); // score 1
      expect(result[1].game.id).toBe('3'); // score 2
      expect(result[2].game.id).toBe('2'); // score 4, title A
      expect(result[3].game.id).toBe('1'); // score 4, title B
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
      const game1 = makeGame({ id: '1', title: 'C', manualRank: createManualRank(1), owned: true });
      const game2 = makeGame({ id: '2', title: 'B', manualRank: createManualRank(1), owned: true });
      const game3 = makeGame({ id: '3', title: 'A', manualRank: createManualRank(1), owned: true });
      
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
        id: '1', 
        metascore: null, 
        hltbMain: null, 
        hltbCompletionist: null,
        manualRank: createManualRank(1), 
        owned: true 
      });
      const game2 = makeGame({ 
        id: '2', 
        metascore: createMetascore(85), 
        hltbMain: createHLTB(20),
        hltbCompletionist: createHLTB(40),
        manualRank: createManualRank(2), 
        owned: true 
      });
      
      const result = rankGames([game2, game1]);
      
      expect(result[0].game.id).toBe('1');
      expect(result[1].game.id).toBe('2');
    });
  });

  describe('Position assignment', () => {
    it('assigns correct positions', () => {
      const game1 = makeGame({ id: '1', manualRank: createManualRank(3), owned: true });
      const game2 = makeGame({ id: '2', manualRank: createManualRank(1), owned: true });
      const game3 = makeGame({ id: '3', manualRank: createManualRank(2), owned: true });
      
      const result = rankGames([game1, game2, game3]);
      
      expect(result[0].position).toBe(1);
      expect(result[1].position).toBe(2);
      expect(result[2].position).toBe(3);
    });

    it('assigns positions correctly with ties', () => {
      const game1 = makeGame({ id: '1', manualRank: createManualRank(1), owned: true });
      const game2 = makeGame({ id: '2', manualRank: createManualRank(1), owned: true });
      
      const result = rankGames([game1, game2]);
      
      expect(result[0].position).toBe(1);
      expect(result[1].position).toBe(2);
    });
  });

  describe('Pure function behavior', () => {
    it('returns same output for same input', () => {
      const games = [
        makeGame({ id: '1', manualRank: createManualRank(2), owned: true }),
        makeGame({ id: '2', manualRank: createManualRank(1), owned: false }),
      ];
      
      const result1 = rankGames(games);
      const result2 = rankGames(games);
      
      expect(result1).toEqual(result2);
    });

    it('does not mutate input array', () => {
      const games = [
        makeGame({ id: '1', manualRank: createManualRank(2), owned: true }),
        makeGame({ id: '2', manualRank: createManualRank(1), owned: true }),
      ];
      
      const originalOrder = [games[0].id, games[1].id];
      rankGames(games);
      
      expect([games[0].id, games[1].id]).toEqual(originalOrder);
    });
  });
});