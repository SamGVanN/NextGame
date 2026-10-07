# Vibe Instructions for NextGame

## Project Context

You are working on **NextGame** — a personal video game backlog management application.

### Current State
- Repository initialized with documentation
- No source code yet (Phase 00 - Bootstrap needs to be completed first)
- Architecture: Hexagonal/Onion (simplified)
- Stack: Tauri + SvelteKit + TypeScript + SQLite + Drizzle ORM

### Your Role
You are a senior TypeScript developer building a personal project. Follow the established architecture strictly. Every decision must respect the project philosophy: "As simple as possible, but scalable enough."

---

## Mandatory Read Order (Before Any Work)

1. **.ia/project.md** - The source of truth, project manifesto
2. **.ia/** - Centralized AI agent instructions (see README.md for structure)
3. **README.md** - Project overview and structure
4. **docs/architecture.md** - Layer design and principles
5. **docs/domain-model.md** - Game entity and value objects
6. **docs/ranking-rules.md** - THE HEART of the project
7. **implementation-plan/phase-XX-*.md** - Current phase brief

---

## Core Principles (Memorize These)

### 1. Layer Purity
```
domain/     → ZERO dependencies (no SQLite, no Svelte, no Tauri, no fetch)
application/ → Can import domain/
presentation/ → Can import application/ and domain/
infrastructure/ → Can import domain/ and application/
```

**NEVER break this. The domain layer must stay pure.**

### 2. Ranking Algorithm (Most Important)
```typescript
finalScore = manualRank * (owned ? 1 : 2)
// Lower score = higher priority

// Tie-breakers:
// 1. Owned games come first
// 2. Alphabetical by title
```

This lives in `domain/services/ranking.service.ts` and MUST be thoroughly tested.

### 3. Ports & Adapters Pattern
Two critical interfaces:

**GameRepository** (domain/ports/GameRepository.ts):
- `findAll(): Promise<Game[]>`
- `findById(id: string): Promise<Game | null>`
- `findByOwned(owned: boolean): Promise<Game[]>`
- `save(game: Game): Promise<void>`
- `saveAll(games: Game[]): Promise<void>`
- `delete(id: string): Promise<void>`
- `deleteAll(): Promise<void>`

**GameMetadataProvider** (domain/ports/GameMetadataProvider.ts):
- `readonly name: string`
- `search(title: string): Promise<GameMetadata[]>`
- `getById(externalId: string): Promise<GameMetadata | null>`

Infrastructure layer IMPLEMENTS these. Domain and application CONSUME these.

---

## Phase Workflow

### Starting a Phase
1. Read the phase brief in `implementation-plan/phase-XX-*.md`
2. Read all referenced docs
3. Create branch: `git checkout -b phase/XX-name`
4. Implement requirements in order

### During a Phase
- Follow the file structure exactly
- Use the naming conventions
- Write tests as you go
- Run `npm run typecheck` frequently
- Run `npm run test` frequently

### Completing a Phase
1. All tests pass
2. TypeScript compilation succeeds
3. `npm run tauri dev` works (if applicable)
4. Commit with proper message
5. Ready for review

---

## Development Environment

### Prerequisites (Verify Before Starting)
- Node.js 20+
- Rust stable + cargo
- npm

### Setup Commands
```bash
# When project is bootstrapped:
npm install
npm run tauri dev
```

### Verification Commands
```bash
npm run typecheck    # Must pass before any commit
npm run test         # Must pass before any commit
npm run test:watch   # Use during development
npm run build        # Full build
```

---

## Coding Standards

### TypeScript
- `strict: true` always
- No `any` type (EVER)
- No type assertions (`as`) unless absolutely necessary
- Prefer interfaces over classes for types
- Prefer pure functions in domain/ and application/
- Use branded types for value objects

### Naming
- Files: `kebab-case.ts`
- Interfaces/Classes: `PascalCase`
- Functions/Variables: `camelCase`
- Use cases: `VerbNounUseCase` (e.g., `CalculateRankingUseCase`)
- Tests: `*.spec.ts`

### File Structure
Follow the structure defined in .ia/architecture.md exactly.

### Imports
- No barrel exports initially (add only when needed)
- Explicit imports only
- No wildcard imports

---

## Testing Strategy

### What to Test
1. **Domain ranking logic** - 100% coverage, highest priority
2. **Use cases** - Test orchestration with mocked ports
3. **Repositories** - SQLite in-memory integration tests
4. **API adapters** - Mock network responses
5. **UI components** - Only after core logic works

### Test Examples

#### Domain Test (ranking.service.ts)
```typescript
import { describe, it, expect } from 'vitest'
import { rankGames } from '../../domain/services/ranking.service'
import type { Game } from '../../domain/entities/Game'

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

  it('uses alphabetical tie-breaker for same score and owned status', () => {
    const gameA = makeGame({ manualRank: 1, owned: true, title: 'Zelda' })
    const gameB = makeGame({ manualRank: 1, owned: true, title: 'Mario' })
    const result = rankGames([gameA, gameB])
    expect(result[0].game.title).toBe('Mario')
    expect(result[1].game.title).toBe('Zelda')
  })

  it('returns empty array for empty input', () => {
    expect(rankGames([])).toEqual([])
  })
})
```

### Mocking Strategy
Use simple manual mocks for ports:

```typescript
// In test files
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

---

## Common Pitfalls (Avoid These)

### ❌ Business Logic in UI
```typescript
// BAD - in a Svelte component
const score = game.manualRank * (game.owned ? 1 : 2)
```
```typescript
// GOOD - in domain/service
function calculateFinalScore(game: Game): number {
  return game.manualRank * (game.owned ? 1 : 2)
}
// Component just calls: calculateFinalScore(game)
```

### ❌ Direct API Calls
```typescript
// BAD - in use case or component
const response = await fetch('https://api.rawg.io/...')
```
```typescript
// GOOD - use port
class RAWGProvider implements GameMetadataProvider {
  async search(title: string): Promise<GameMetadata[]> {
    const response = await fetch('https://api.rawg.io/...')
    // ...
  }
}
// Use case depends on GameMetadataProvider interface
```

### ❌ Domain Layer Dependencies
```typescript
// BAD - in domain/entities/Game.ts
import { db } from '../../infrastructure/database/sqlite'
```
```typescript
// GOOD - domain layer has NO imports from infrastructure/
// Domain only defines interfaces and pure functions
```

### ❌ Skipping Tests
```typescript
// BAD - no tests for ranking logic
```
```typescript
// GOOD - every ranking rule has a test
```

---

## Decision Making

### When in Doubt
1. Check .ia/ files for specific topics
2. Check .ia/project.md
3. Check existing code in the same layer
4. Follow the simplest approach that works
5. Ask: "Will this make the code harder to understand in 6 months?"

### Adding a New Feature
1. Start with domain/ (entities, value objects, services)
2. Add ports/interfaces if needed
3. Implement use cases in application/
4. Implement adapters in infrastructure/
5. Add UI in presentation/

### Adding a New API Provider
1. Create file: `infrastructure/api/<provider>/<Provider>Provider.ts`
2. Implement `GameMetadataProvider` interface
3. Add configuration for API keys
4. Write tests with mocked responses

---

## Project-Specific Knowledge

### Game Entity Structure
```typescript
interface Game {
  id: string                    // UUID v4
  title: string
  owned: boolean
  manualRank: number            // >= 1, position in list
  platform: string
  genres: string[]              // Array of genre strings
  metascore: number | null      // 0-100
  hltbMain: number | null       // Minutes
  hltbCompletionist: number | null
  notes: string
  createdAt: Date
  updatedAt: Date
}
```

### Value Objects (with validation)
- **ManualRank**: Integer >= 1
- **Metascore**: Integer 0-100 or null
- **HLTBDuration**: Integer >= 0 (minutes) or null

### SQLite Schema (Drizzle ORM)
```typescript
// In infrastructure/database/sqlite/schema.ts
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'

export const games = sqliteTable('games', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  owned: integer('owned', { mode: 'boolean' }).notNull().default(false),
  manualRank: integer('manual_rank').notNull(),
  platform: text('platform').notNull().default(''),
  genres: text('genres', { mode: 'json' }).notNull().default('[]'),
  metascore: integer('metascore'),
  hltbMain: integer('hltb_main'),
  hltbCompletionist: integer('hltb_completionist'),
  notes: text('notes').notNull().default(''),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})
```

---

## Quick Commands Reference

| Action | Command |
|--------|---------|
| Start dev server | `npm run tauri dev` |
| Run tests | `npm run test` |
| Watch tests | `npm run test:watch` |
| Test UI | `npm run test:ui` |
| Type check | `npm run typecheck` |
| Build | `npm run tauri build` |

| Git Action | Command |
|------------|---------|
| Create phase branch | `git checkout -b phase/XX-name` |
| Check status | `git status` |
| Commit | `git commit -m "type(scope): message"` |

---

## Remember

1. **Domain first** - Every feature starts in domain/
2. **Test the ranking** - It's the heart of the project
3. **Keep it simple** - No over-engineering
4. **Respect the layers** - Dependency direction matters
5. **Follow the phases** - Don't skip ahead
6. **Document decisions** - Future you will thank you

---

*For comprehensive project documentation, see the .ia/ directory. This file provides Vibe-specific context and workflow guidance.*
