# NextGame - Quick Reference

> **TL;DR for common tasks**
> Bookmark this file for everyday development.

---

## Essential Commands

### Development

| Action | Command | Notes |
|--------|---------|-------|
| Install dependencies | `npm install` | First time setup |
| Start dev server | `npm run tauri dev` | Runs Tauri + SvelteKit |
| Build for production | `npm run tauri build` | Creates installers |

### Testing

| Action | Command | Notes |
|--------|---------|-------|
| Run all tests | `npm run test` | Must pass before commit |
| Watch mode | `npm run test:watch` | Auto-rerun on changes |
| Vitest UI | `npm run test:ui` | Visual test runner |
| Test with coverage | `npm run test -- --coverage` | Check test coverage |

### Verification

| Action | Command | Notes |
|--------|---------|-------|
| Type check | `npm run typecheck` | Must pass before commit |
| Lint | `npm run lint` | If configured |

---

## Essential Files to Read

### Project Foundation

| File | Purpose | When to Read |
|------|---------|--------------|
| `.ia/project.md` | Project manifesto, goals, philosophy | **FIRST** |
| `.ia/README.md` | AI agent instructions overview | Before starting |
| `.ia/architecture.md` | Layer structure, dependencies | Before starting |
| `.ia/architecture.md` | Layer structure, dependencies | Before coding |
| `.ia/ranking-rules.md` | **THE HEART** - Ranking algorithm | **SECOND** |
| `README.md` | Project overview | Before starting |

### Architecture & Design

| File | Purpose |
|------|---------|
| `docs/architecture.md` | Detailed layer design |
| `docs/domain-model.md` | Game entity, value objects, schema |
| `docs/ranking-rules.md` | Ranking algorithm edge cases |

### Implementation Guides

| File | Purpose |
|------|---------|
| `docs/development-guide.md` | Phases, conventions, stack details |
| `docs/api-providers.md` | GameMetadataProvider interface |
| `docs/data-backup.md` | Snapshot strategy |
| `.ia/development.md` | Phase workflow, development environment |
| `.ia/coding-standards.md` | TypeScript conventions, naming |

### Implementation Plans

| Phase | File |
|-------|------|
| 00 | `implementation-plan/phase-00-bootstrap.md` |
| 01 | `implementation-plan/phase-01-domain.md` |
| 02 | `implementation-plan/phase-02-persistence.md` |
| 03 | `implementation-plan/phase-03-use-cases.md` |
| 04 | `implementation-plan/phase-04-backup.md` |
| 05 | `implementation-plan/phase-05-api-providers.md` |
| 06 | `implementation-plan/phase-06-ui-foundation.md` |
| 07 | `implementation-plan/phase-07-ui-main-views.md` |
| 08 | `implementation-plan/phase-08-ui-settings.md` |

---

## File Structure Reference

```
src/
├── domain/                    # Phase 01 - Pure business logic
│   ├── entities/              # Game.ts, etc.
│   ├── value-objects/         # ManualRank.ts, Metascore.ts
│   ├── services/              # ranking.service.ts
│   ├── ports/                 # GameRepository.ts, GameMetadataProvider.ts
│   └── types/                 # RankedGame.ts, GameList.ts
├── application/               # Phase 03 - Use cases
│   ├── use-cases/             # CalculateRankingUseCase.ts
│   ├── dto/                   # GameDTO.ts
│   └── services/              # Orchestration services
├── infrastructure/            # Phases 02, 04, 05 - Adapters
│   ├── database/
│   │   ├── sqlite/
│   │   │   ├── schema.ts      # Drizzle schema
│   │   │   └── migrations/    # Migration files
│   │   └── repositories/      # SQLiteGameRepository.ts
│   ├── api/
│   │   ├── rawg/              # RAWGProvider.ts
│   │   ├── igdb/              # IGDBProvider.ts
│   │   └── hltb/              # HLTBProvider.ts
│   ├── tauri/                 # Tauri-specific code
│   └── filesystem/            # Backup, export/import
├── presentation/              # Phases 06, 07, 08 - UI
│   ├── components/
│   ├── stores/
│   ├── pages/
│   ├── dnd/
│   └── styles/
└── shared/                    # Shared utilities
    ├── utils/
    ├── constants/
    └── types/

data/
└── backups/                   # JSON snapshots
```

---

## Technology Stack Quick Reference

| Purpose | Technology | Key Files |
|---------|------------|------------|
| Desktop Shell | Tauri | `src-tauri/` |
| Frontend | SvelteKit (SPA mode) | `src/` |
| Styling | Tailwind CSS v4 | `tailwind.config.js` |
| Language | TypeScript (strict mode) | `tsconfig.json` |
| Database | SQLite | `src/infrastructure/database/` |
| ORM | Drizzle ORM | `src/infrastructure/database/sqlite/schema.ts` |
| Validation | Zod | `src/shared/validation/` |
| Testing | Vitest | `vitest.config.ts` |
| Drag & Drop | SortableJS | To be added |

---

## Ranking Algorithm Quick Reference

```typescript
// THE CORE - Memorize this
finalScore = manualRank * (owned ? 1 : 2)
// Lower score = higher priority

// Tie-breakers:
// 1. Owned games come first
// 2. Alphabetical by title (A-Z)
```

**Location**: `domain/services/ranking.service.ts`

---

## Common Code Patterns

### Creating a Game

```typescript
import { Game } from '../domain/entities/Game'

const game: Game = {
  id: crypto.randomUUID(),
  title: 'The Witcher 3',
  owned: true,
  manualRank: 1,
  platform: 'PC',
  genres: ['RPG', 'Adventure'],
  metascore: 92,
  hltbMain: 100, // hours
  hltbCompletionist: 150, // hours
  notes: 'Fantastic game!',
  createdAt: new Date(),
  updatedAt: new Date(),
}
```

### Implementing a Port

```typescript
// domain/ports/GameRepository.ts (interface)
export interface GameRepository {
  findAll(): Promise<Game[]>
  findById(id: string): Promise<Game | null>
  // ...
}

// infrastructure/database/repositories/SQLiteGameRepository.ts (implementation)
import type { GameRepository } from '../../../domain/ports/GameRepository'

export class SQLiteGameRepository implements GameRepository {
  async findAll(): Promise<Game[]> {
    // Implementation using Drizzle
  }
  // ...
}
```

### Creating a Use Case

```typescript
// application/use-cases/CalculateRankingUseCase.ts
import type { GameRepository } from '../../domain/ports/GameRepository'
import { rankGames } from '../../domain/services/ranking.service'

export class CalculateRankingUseCase {
  constructor(private gameRepository: GameRepository) {}

  async execute(): Promise<RankedGame[]> {
    const games = await this.gameRepository.findAll()
    return rankGames(games)
  }
}
```

### Testing Pattern

```typescript
// tests/domain/ranking.spec.ts
import { describe, it, expect } from 'vitest'
import { rankGames } from '../../domain/services/ranking.service'

function makeGame(overrides = {}) {
  return {
    id: 'test-id',
    title: 'Test Game',
    owned: true,
    manualRank: 1,
    // ... other defaults
    ...overrides,
  }
}

describe('rankGames', () => {
  it('sorts by finalScore ascending', () => {
    const games = [
      makeGame({ manualRank: 3, owned: true }), // score 3
      makeGame({ manualRank: 1, owned: true }), // score 1
    ]
    const result = rankGames(games)
    expect(result[0].finalScore).toBe(1)
  })
})
```

---

## Git Quick Reference

### Common Git Commands

| Action | Command |
|--------|---------|
| Check status | `git status` |
| Add all changes | `git add .` |
| Add specific file | `git add src/domain/Game.ts` |
| Commit | `git commit -m "feat(domain): add Game entity"` |
| Push | `git push origin phase/01-domain` |
| Pull | `git pull origin main` |
| Create branch | `git checkout -b phase/01-domain` |
| Switch branch | `git checkout main` |
| Merge | `git merge main` |
| Rebase | `git rebase main` |

### Branch Types

| Type | Format | Example |
|------|--------|---------|
| Phase | `phase/XX-name` | `phase/01-domain` |
| Feature | `feature/description` | `feature/add-rawg` |
| Fix | `fix/description` | `fix/ranking-bug` |
| Docs | `docs/description` | `docs/update-readme` |

### Commit Message Format

```
type(scope): message

feat(domain): add Game entity
test(domain): add ranking tests
fix(ranking): correct tie-breaker
```

---

## File Templates

### New Entity

```typescript
// src/domain/entities/Game.ts

export interface Game {
  id: string
  title: string
  owned: boolean
  manualRank: number
  platform: string
  genres: string[]
  metascore: number | null
  hltbMain: number | null
  hltbCompletionist: number | null
  notes: string
  createdAt: Date
  updatedAt: Date
}
```

### New Value Object

```typescript
// src/domain/value-objects/ManualRank.ts

export type ManualRank = number & { readonly brand: unique symbol }

export function createManualRank(value: number): ManualRank {
  if (value < 1) {
    throw new Error('ManualRank must be >= 1')
  }
  return value as ManualRank
}
```

### New Port

```typescript
// src/domain/ports/GameRepository.ts

export interface GameRepository {
  findAll(): Promise<Game[]>
  findById(id: string): Promise<Game | null>
  findByOwned(owned: boolean): Promise<Game[]>
  save(game: Game): Promise<void>
  saveAll(games: Game[]): Promise<void>
  delete(id: string): Promise<void>
  deleteAll(): Promise<void>
}
```

---

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| TypeScript errors | Run `npm run typecheck` |
| Tests failing | Run `npm run test` |
| Tauri not starting | Check Rust installation |
| SQLite errors | Check database file permissions |
| Import errors | Check file paths, layer boundaries |

### Debugging

```bash
# Debug TypeScript
npm run typecheck

# Debug tests
npm run test:ui

# Debug Tauri
npm run tauri dev -- --verbose

# Check Node.js version
node --version

# Check npm version
npm --version

# Check Rust version
rustc --version
```

---

## Useful Links

- [Tauri Documentation](https://tauri.app/v1/)
- [SvelteKit Documentation](https://kit.svelte.dev/)
- [Drizzle ORM](https://orm.drizzle.team/)
- [Zod Documentation](https://zod.dev/)
- [Vitest Documentation](https://vitest.dev/)
- [SortableJS](https://sortablejs.github.io/Sortable/)

---

*Bookmark this file! It contains everything you need for daily development.*

*See [.ia/README.md](./README.md) for the full documentation structure*
