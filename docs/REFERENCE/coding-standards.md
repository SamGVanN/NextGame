# NextGame - Coding Standards

## TypeScript Configuration

### tsconfig.json Requirements

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true
  }
}
```

**These are mandatory.** Never disable strict mode.

---

## Code Style

### ✅ Do This

| Principle | Example |
|-----------|---------|
| Prefer **functions** over classes | `function calculateScore(game: Game): number` |
| Use **interfaces** for types | `interface Game { id: string; ... }` |
| Use **branded types** for value objects | `type ManualRank = number & { readonly brand: unique symbol }` |
| Use **Zod** for runtime validation | `const GameSchema = z.object({ ... })` |
| Use **explicit types** | `const rank: number = 1` |
| Use **const** for constants | `const MAX_RANK = 100` |

### ❌ Never Do This

| Anti-Pattern | Why | Fix |
|--------------|-----|-----|
| `any` type | Hides bugs | Use proper types |
| Type assertions (`as`) | Bypasses type safety | Use type guards or proper types |
| Business logic in UI | Breaks separation of concerns | Put in domain/ or application/ |
| Direct API calls from use cases | Bypasses adapter pattern | Use GameMetadataProvider port |
| Circular dependencies | Breaks layer purity | Restructure imports |

---

## Naming Conventions

### Files
- Use **kebab-case** for file names
- Use **`.ts`** extension
- Examples: `game-repository.ts`, `calculate-ranking.use-case.ts`, `ranking.service.ts`

### Identifiers

| Type | Convention | Example |
|------|------------|---------|
| Classes/Interfaces | PascalCase | `class Game`, `interface GameRepository` |
| Functions | camelCase | `function rankGames()` |
| Variables | camelCase | `const finalScore = ...` |
| Constants | UPPER_SNAKE_CASE | `const MAX_RANK = 100` |
| Use Cases | VerbNounUseCase | `CalculateRankingUseCase` |
| Tests | `*.spec.ts` | `ranking.service.spec.ts` |
| Private members | `_prefix` | `private _id: string` |

### Type Names

| Type | Convention | Example |
|------|------------|---------|
| Interface | PascalCase | `Game`, `GameRepository` |
| Type alias | PascalCase | `GameId`, `ManualRank` |
| Enum | PascalCase | `Platform` |
| Union type | PascalCase | `GameStatus` |
| Generic | PascalCase | `Repository<T>` |

---

## File Organization

### Import Order

```typescript
// 1. Node.js built-ins
import path from 'path'

// 2. External dependencies (alphabetical)
import { describe, it, expect } from 'vitest'
import { z } from 'zod'

// 3. Internal imports (by layer: domain → application → presentation → infrastructure)
import { Game } from '../../domain/entities/Game'
import { rankGames } from '../../domain/services/ranking.service'
import { CalculateRankingUseCase } from '../../application/use-cases/CalculateRankingUseCase'

// 4. Local imports (relative)
import { mockRepository } from './test-fixtures'
```

### Import Style

- ✅ **Explicit imports**: `import { Game } from './Game'`
- ❌ **Wildcard imports**: `import * as Game from './Game'`
- ❌ **Barrel exports initially**: Add only when needed

---

## TypeScript Patterns

### Value Objects

Use branded types or classes with validation for value objects:

```typescript
// Branded type with validation
const ManualRankSchema = z.number().int().min(1)
type ManualRank = z.infer<typeof ManualRankSchema>

// Or with runtime validation
function createManualRank(value: number): ManualRank {
  return ManualRankSchema.parse(value)
}
```

### DTOs (Data Transfer Objects)

Create DTOs in `application/dto/` for data crossing layer boundaries:

```typescript
// application/dto/GameDTO.ts
export interface GameDTO {
  id: string
  title: string
  owned: boolean
  manualRank: number
  // ... other fields
}

// Convert domain entity to DTO
function gameToDTO(game: Game): GameDTO {
  return {
    id: game.id,
    title: game.title,
    owned: game.owned,
    manualRank: game.manualRank,
  }
}
```

### Ports (Interfaces)

Define ports in `domain/ports/`:

```typescript
// domain/ports/GameRepository.ts
export interface GameRepository {
  findAll(): Promise<Game[]>
  findById(id: string): Promise<Game | null>
  // ...
}

// domain/ports/GameMetadataProvider.ts
export interface GameMetadataProvider {
  readonly name: string
  search(title: string): Promise<GameMetadata[]>
  getById(externalId: string): Promise<GameMetadata | null>
}
```

---

## Error Handling

### Never Throw Raw Errors

```typescript
// BAD
function getGame(id: string) {
  if (!games.find(g => g.id === id)) {
    throw new Error('Game not found')
  }
}

// GOOD
function getGame(id: string): Game | null {
  return games.find(g => g.id === id) ?? null
}

// Or with custom error
import { GameNotFoundError } from '../errors'
function getGameOrThrow(id: string): Game {
  const game = games.find(g => g.id === id)
  if (!game) throw new GameNotFoundError(id)
  return game
}
```

### Use Null Objects

```typescript
// Instead of throwing when not found
async function findById(id: string): Promise<Game | null> {
  const game = await db.games.find(id)
  return game ?? null
}
```

---

## Async/Await

### Always Use Async/Await

```typescript
// BAD - callback hell
function getGame(id: string, callback: (game: Game) => void) { ... }

// GOOD - modern async
async function getGame(id: string): Promise<Game | null> { ... }
```

### Error Handling in Async

```typescript
async function getGameWithMetadata(id: string): Promise<Game> {
  try {
    const game = await gameRepository.findById(id)
    if (!game) throw new GameNotFoundError(id)
    
    const metadata = await metadataProvider.getById(game.externalId)
    return { ...game, metadata }
  } catch (error) {
    // Log and re-throw or handle
    console.error('Failed to get game:', error)
    throw error
  }
}
```

---

## Formatting

- Use **2 spaces** for indentation
- Use **single quotes** for strings
- Use **semicolons** at the end of statements
- **No trailing commas** in objects/arrays (optional, but consistent)
- **Max line length**: 100-120 characters

### Example

```typescript
// GOOD
const game: Game = {
  id: crypto.randomUUID(),
  title: 'The Legend of Zelda',
  owned: true,
  manualRank: 1,
  platform: 'Nintendo Switch',
  genres: ['Adventure', 'Action'],
};

// BAD - inconsistent
const game: Game = {
    id: crypto.randomUUID(),
    title: "The Legend of Zelda",
    owned: true
}
```

---

*See [testing.md](./testing.md) for testing conventions*
*See [git.md](./git.md) for commit message conventions*
