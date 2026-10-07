# NextGame - Testing Strategy

## Testing Priority Order

| Priority | Area | Reason |
|----------|------|--------|
| 1 | **Domain ranking logic** | Heart of the project, must be bulletproof |
| 2 | **Use cases** | Orchestration with mocked ports |
| 3 | **Repository integration** | SQLite in-memory tests |
| 4 | **API adapters** | Mocked network responses |
| 5 | **UI components** | Only after core logic works |

---

## Test File Locations

Two accepted patterns:

1. **Co-located**: `*.spec.ts` next to implementation file
   ```
   src/domain/services/
   ├── ranking.service.ts
   └── ranking.service.spec.ts
   ```

2. **In tests/ directory**:
   ```
   src/tests/
   ├── domain/
   │   └── ranking.spec.ts
   ├── application/
   └── infrastructure/
   ```

---

## Test Examples

### 1. Domain Ranking Service Test

**File**: `tests/domain/ranking.spec.ts` or `domain/services/ranking.service.spec.ts`

```typescript
import { describe, it, expect } from 'vitest'
import { rankGames } from '../../domain/services/ranking.service'
import type { Game } from '../../domain/entities/Game'

// Test helper function
function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    id: 'test-id',
    title: 'Test Game',
    owned: true,
    manualRank: 1,
    platform: 'PC',
    genres: [],
    metascore: null,
    hltbMain: null,
    hltbCompletionist: null,
    notes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

describe('rankGames', () => {
  describe('finalScore calculation', () => {
    it('calculates finalScore correctly for owned game', () => {
      const game = makeGame({ manualRank: 3, owned: true })
      const result = rankGames([game])
      expect(result[0].finalScore).toBe(3)
    })

    it('calculates finalScore correctly for unowned game', () => {
      const game = makeGame({ manualRank: 2, owned: false })
      const result = rankGames([game])
      expect(result[0].finalScore).toBe(4) // 2 * 2
    })
  })

  describe('sorting', () => {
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
      expect(result[1].game.owned).toBe(false)
    })

    it('uses alphabetical tie-breaker for same score and owned status', () => {
      const gameA = makeGame({ manualRank: 1, owned: true, title: 'Zelda' })
      const gameB = makeGame({ manualRank: 1, owned: true, title: 'Mario' })
      const result = rankGames([gameA, gameB])
      expect(result[0].game.title).toBe('Mario')
      expect(result[1].game.title).toBe('Zelda')
    })
  })

  describe('edge cases', () => {
    it('returns empty array for empty input', () => {
      expect(rankGames([])).toEqual([])
    })

    it('handles single game correctly', () => {
      const game = makeGame({ manualRank: 1, owned: true })
      const result = rankGames([game])
      expect(result).toHaveLength(1)
      expect(result[0].game.id).toBe('test-id')
    })

    it('handles all games with same score and owned status', () => {
      const games = [
        makeGame({ manualRank: 1, owned: true, title: 'C' }),
        makeGame({ manualRank: 1, owned: true, title: 'A' }),
        makeGame({ manualRank: 1, owned: true, title: 'B' }),
      ]
      const result = rankGames(games)
      expect(result[0].game.title).toBe('A')
      expect(result[1].game.title).toBe('B')
      expect(result[2].game.title).toBe('C')
    })
  })
})
```

### 2. Use Case Test with Mocked Ports

**File**: `tests/application/CalculateRankingUseCase.spec.ts`

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CalculateRankingUseCase } from '../../application/use-cases/CalculateRankingUseCase'
import type { GameRepository } from '../../domain/ports/GameRepository'
import type { Game } from '../../domain/entities/Game'

// Mock implementation
const mockRepository: GameRepository = {
  findAll: vi.fn(),
  findById: vi.fn(),
  findByOwned: vi.fn(),
  save: vi.fn(),
  saveAll: vi.fn(),
  delete: vi.fn(),
  deleteAll: vi.fn(),
}

function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    id: 'test-id',
    title: 'Test Game',
    owned: true,
    manualRank: 1,
    platform: 'PC',
    genres: [],
    metascore: null,
    hltbMain: null,
    hltbCompletionist: null,
    notes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

describe('CalculateRankingUseCase', () => {
  let useCase: CalculateRankingUseCase

  beforeEach(() => {
    useCase = new CalculateRankingUseCase(mockRepository)
    vi.resetAllMocks()
  })

  it('returns ranked games', async () => {
    const games = [
      makeGame({ manualRank: 2, owned: true }),
      makeGame({ manualRank: 1, owned: true }),
    ]
    mockRepository.findAll.mockResolvedValue(games)

    const result = await useCase.execute()

    expect(result).toHaveLength(2)
    expect(result[0].finalScore).toBe(1)
    expect(result[1].finalScore).toBe(2)
    expect(mockRepository.findAll).toHaveBeenCalledOnce()
  })

  it('returns empty array when no games', async () => {
    mockRepository.findAll.mockResolvedValue([])

    const result = await useCase.execute()

    expect(result).toEqual([])
  })
})
```

### 3. Repository Integration Test

**File**: `tests/infrastructure/SQLiteGameRepository.spec.ts`

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { SQLiteGameRepository } from '../../infrastructure/database/repositories/SQLiteGameRepository'
import { db } from '../../infrastructure/database/sqlite'
import { games } from '../../infrastructure/database/sqlite/schema'
import type { Game } from '../../domain/entities/Game'

function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    id: crypto.randomUUID(),
    title: 'Test Game',
    owned: true,
    manualRank: 1,
    platform: 'PC',
    genres: [],
    metascore: null,
    hltbMain: null,
    hltbCompletionist: null,
    notes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

describe('SQLiteGameRepository', () => {
  let repository: SQLiteGameRepository

  beforeAll(async () => {
    repository = new SQLiteGameRepository(db)
    // Setup test database
    await db.delete(games)
  })

  afterAll(async () => {
    await db.delete(games)
  })

  it('saves and finds a game', async () => {
    const game = makeGame({ title: 'Test Game' })
    await repository.save(game)

    const found = await repository.findById(game.id)
    expect(found).not.toBeNull()
    expect(found?.title).toBe('Test Game')
  })

  it('finds all games', async () => {
    const game1 = makeGame({ title: 'Game 1' })
    const game2 = makeGame({ title: 'Game 2' })
    
    await repository.save(game1)
    await repository.save(game2)

    const all = await repository.findAll()
    expect(all).toHaveLength(2)
  })

  it('finds games by owned status', async () => {
    const ownedGame = makeGame({ title: 'Owned', owned: true })
    const unownedGame = makeGame({ title: 'Unowned', owned: false })
    
    await repository.save(ownedGame)
    await repository.save(unownedGame)

    const owned = await repository.findByOwned(true)
    expect(owned).toHaveLength(1)
    expect(owned[0].title).toBe('Owned')
  })
})
```

### 4. API Adapter Test with Mocked Network

**File**: `tests/infrastructure/RAWGProvider.spec.ts`

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { RAWGProvider } from '../../infrastructure/api/rawg/RAWGProvider'
import type { GameMetadata } from '../../domain/ports/GameMetadataProvider'

// Mock global fetch
vi.stubGlobal('fetch', vi.fn())

describe('RAWGProvider', () => {
  let provider: RAWGProvider

  beforeEach(() => {
    provider = new RAWGProvider()
    vi.resetAllMocks()
  })

  it('searches for games', async () => {
    const mockResponse: GameMetadata[] = [
      { id: '1', name: 'The Witcher 3', metascore: 92 }
    ]
    
    global.fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: mockResponse })
    })

    const results = await provider.search('Witcher')

    expect(results).toHaveLength(1)
    expect(results[0].name).toBe('The Witcher 3')
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('witcher'),
      expect.anything()
    )
  })

  it('handles API errors', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 404,
    })

    const results = await provider.search('Non-existent')

    expect(results).toEqual([])
  })
})
```

---

## Mocking Strategy

### Manual Mocks

For simple cases, create manual mock objects:

```typescript
const mockRepository: GameRepository = {
  findAll: async () => [makeGame()],
  findById: async () => null,
  findByOwned: async () => [],
  save: async () => {},
  saveAll: async () => {},
  delete: async () => {},
  deleteAll: async () => {},
}
```

### Using Vitest Mocks

For more control, use Vitest's mocking:

```typescript
import { vi } from 'vitest'

const mockRepository: GameRepository = {
  findAll: vi.fn().mockResolvedValue([]),
  findById: vi.fn().mockResolvedValue(null),
  // ...
}

// In tests
mockRepository.findAll.mockResolvedValue([game1, game2])
```

### Mocking Entire Modules

```typescript
vi.mock('../../infrastructure/database/repositories/SQLiteGameRepository', () => ({
  SQLiteGameRepository: vi.fn().mockImplementation(() => ({
    findAll: vi.fn().mockResolvedValue([]),
    // ...
  }))
}))
```

---

## Test Data Helpers

Create helper functions to generate test data:

```typescript
// tests/test-fixtures.ts
export function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    id: crypto.randomUUID(),
    title: 'Test Game',
    owned: true,
    manualRank: 1,
    platform: 'PC',
    genres: [],
    metascore: null,
    hltbMain: null,
    hltbCompletionist: null,
    notes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

export function makeRankedGame(overrides: Partial<RankedGame> = {}): RankedGame {
  return {
    game: makeGame(),
    finalScore: 1,
    ...overrides,
  }
}
```

---

## Test Running

### Commands

```bash
# Run all tests once
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with Vitest UI
npm run test:ui

# Run tests for a specific file
npm run test -- domain/ranking.spec.ts

# Run tests with coverage
npm run test -- --coverage
```

### Coverage Requirements

| Area | Minimum Coverage |
|------|------------------|
| domain/ranking.service.ts | 100% |
| domain/ entities | 100% |
| application/ use-cases | 90% |
| infrastructure/ repositories | 80% |
| infrastructure/ providers | 80% |

---

## Best Practices

1. **Test behavior, not implementation** - Tests should verify what the code does, not how it does it
2. **One assertion per test** - Each test should verify one specific behavior
3. **Descriptive test names** - Use `it('should do X when Y')` format
4. **Test edge cases** - Empty inputs, null values, boundary conditions
5. **Keep tests fast** - Avoid real network calls, use mocks
6. **Keep tests isolated** - Each test should set up its own state
7. **Test the happy path first** - Then add error case tests

---

*See [ranking-rules.md](./ranking-rules.md) for the algorithm to test*
*See [development.md](./development.md) for the development workflow*
