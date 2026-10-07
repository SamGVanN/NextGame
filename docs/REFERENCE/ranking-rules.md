# NextGame - Ranking Rules

> **⚠️ THIS IS THE HEART OF THE PROJECT ⚠️**
> This file contains the most important logic. It must ALWAYS be correct.

---

## The Ranking Algorithm

### Final Score Calculation

```typescript
finalScore = manualRank * (owned ? 1 : 2)
// Lower score = higher priority
```

### How It Works

1. **Manual Rank**: User assigns a position (>= 1) to each game in their list
2. **Owned Multiplier**: 
   - If `owned === true`: multiplier = 1
   - If `owned === false`: multiplier = 2
3. **Final Score**: The product determines priority

### Example Calculations

| Game | owned | manualRank | finalScore | Priority |
|------|-------|------------|------------|----------|
| A | true | 1 | 1 * 1 = 1 | Highest |
| B | true | 2 | 2 * 1 = 2 | High |
| C | false | 1 | 1 * 2 = 2 | High |
| D | false | 2 | 2 * 2 = 4 | Low |
| E | true | 3 | 3 * 1 = 3 | Medium |

Sorted by finalScore ascending: **A (1), B (2), C (2), E (3), D (4)**

---

## Tie-Breaking Rules

When two games have the **same finalScore**, the tie is broken in this order:

### 1. Owned Status (Most Important)
**Owned games come first**

```typescript
// Example: Both have finalScore = 2
const ownedGame = { owned: true, manualRank: 2 }   // score = 2
const unownedGame = { owned: false, manualRank: 1 } // score = 2

// ownedGame comes first
```

### 2. Alphabetical by Title
If owned status is the same, sort alphabetically by title (A-Z).

```typescript
// Example: Both owned, both have finalScore = 2
const gameA = { title: "Zelda", owned: true, manualRank: 2 }  // score = 2
const gameB = { title: "Mario", owned: true, manualRank: 2 }  // score = 2

// Mario comes before Zelda
```

---

## Key Interfaces

### GameRepository (Port)

This interface MUST be implemented by the infrastructure layer.

```typescript
interface GameRepository {
  findAll(): Promise<Game[]>
  findById(id: string): Promise<Game | null>
  findByOwned(owned: boolean): Promise<Game[]>
  save(game: Game): Promise<void>
  saveAll(games: Game[]): Promise<void>
  delete(id: string): Promise<void>
  deleteAll(): Promise<void>
}
```

**Implementation**: `infrastructure/database/repositories/SQLiteGameRepository.ts`

### GameMetadataProvider (Port)

This interface MUST be implemented by each API provider.

```typescript
interface GameMetadataProvider {
  readonly name: string
  search(title: string): Promise<GameMetadata[]>
  getById(externalId: string): Promise<GameMetadata | null>
}
```

**Implementations**:
- `infrastructure/api/rawg/RAWGProvider.ts`
- `infrastructure/api/igdb/IGDBProvider.ts`
- `infrastructure/api/hltb/HLTBProvider.ts`

---

## Implementation Location

The ranking logic MUST be implemented in:

```
domain/services/ranking.service.ts
```

### Required Function

```typescript
function rankGames(games: Game[]): RankedGame[]
```

### Expected Behavior

1. Calculate `finalScore` for each game
2. Sort by `finalScore` ascending (lower = higher priority)
3. Apply tie-breakers:
   - Owned games first
   - Alphabetical by title

---

## Testing Requirements

### 100% Coverage for Ranking Logic

Every edge case MUST have a test. See [testing.md](./testing.md) for examples.

### Test Cases to Cover

| Scenario | Expected Result |
|----------|-----------------|
| Basic sorting by finalScore | Lower scores first |
| Tie: same score, different owned status | Owned game first |
| Tie: same score, same owned status | Alphabetical by title |
| Empty input | Return empty array |
| Single game | Return array with one game |
| All games have same score and owned | Alphabetical sort |

### Example Test

```typescript
// From tests/domain/ranking.spec.ts
import { rankGames } from '../../domain/services/ranking.service'

describe('rankGames', () => {
  it('sorts by finalScore ascending', () => {
    const games = [
      makeGame({ manualRank: 3, owned: true }),   // score 3
      makeGame({ manualRank: 1, owned: true }),   // score 1
    ]
    const result = rankGames(games)
    expect(result[0].finalScore).toBe(1)
    expect(result[1].finalScore).toBe(3)
  })

  it('prioritizes owned games on tie', () => {
    const owned = makeGame({ manualRank: 2, owned: true })    // score 2
    const unowned = makeGame({ manualRank: 1, owned: false }) // score 2
    const result = rankGames([unowned, owned])
    expect(result[0].game.owned).toBe(true)
  })
})
```

---

## Edge Cases

### What if manualRank is 0 or negative?
- **Validation**: ManualRank should be >= 1
- **Type**: Use a branded type or Zod validation
- **Runtime**: Throw error or default to 1

### What if owned is null/undefined?
- **Default**: Treat as `false` (unowned)
- **Best Practice**: Make it required with a default value

### What about null/undefined values in Game?
- Use TypeScript strict mode
- Validate at runtime with Zod
- Never use `any` type

---

## Common Mistakes to Avoid

### ❌ Reimplementing the algorithm elsewhere
```typescript
// BAD - in a component
const score = game.manualRank * (game.owned ? 1 : 2)
```

```typescript
// GOOD - in domain/service
function calculateFinalScore(game: Game): number {
  return game.manualRank * (game.owned ? 1 : 2)
}
```

### ❌ Wrong tie-breaker order
```typescript
// BAD - alphabetical before owned status
// games.sort((a, b) => a.title.localeCompare(b.title))
// games.sort((a, b) => a.finalScore - b.finalScore)
```

```typescript
// GOOD - owned status first, then alphabetical
// games.sort((a, b) => a.finalScore - b.finalScore)
// games.sort((a, b) => (b.owned - a.owned) || a.title.localeCompare(b.title))
```

---

## Summary

| Concept | Value |
|---------|-------|
| Algorithm | `manualRank * (owned ? 1 : 2)` |
| Lower score | Higher priority |
| Tie-breaker 1 | Owned games first |
| Tie-breaker 2 | Alphabetical by title |
| Location | `domain/services/ranking.service.ts` |
| Test coverage | 100% required |

**REMEMBER**: This is the most important part of the project. Get it right, test it thoroughly, never duplicate this logic.

---

*See [architecture.md](./architecture.md) for the layer structure*
*See [testing.md](./testing.md) for testing strategy*
