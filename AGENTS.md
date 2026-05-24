# AGENTS.md — NextGame Development Instructions

## Project Purpose

**NextGame** is a lightweight, offline-first desktop application designed to help users manage and prioritize their video game backlog. It replaces an Excel XLSM workflow with a more maintainable, feature-rich solution.

**Core Value Proposition:** Personal game backlog management with automatic ranking based on custom business rules.

**Key Features:**
- Dual lists (owned/unowned games) with manual drag & drop ranking
- Automatic final ranking calculation using weighted scores
- Metadata enrichment via external APIs (IGDB, RAWG, HLTB)
- SQLite persistence with Drizzle ORM
- JSON export/import and automatic backups
- 100% offline, no accounts, no telemetry

---

## Architecture Overview

### Layer Structure

```
┌──────────────────────────────────────┐
│           presentation/              │  SvelteKit + Svelte + Tailwind
│   Components · Stores · Pages · DnD  │  Calls use cases, NEVER recalculates business logic
└──────────────────┬───────────────────┘
                   │ calls
┌──────────────────▼───────────────────┐
│            application/              │  Use cases · DTOs · Orchestration
│   CalculateRankingUseCase, etc.      │  Consumes domain ports, doesn't implement them
└──────────────────┬───────────────────┘
                   │ uses
┌──────────────────▼───────────────────┐
│              domain/                 │  Entities · Value Objects · Rules · Ports
│  Game · ManualRank · Metascore         │  NEVER imports SQL, fetch, Svelte, Tauri
│  ranking.service · GameRepository     │  Pure business logic, zero dependencies
└──────────────────────────────────────┘
                   ▲
                   │ implements ports
┌──────────────────┴───────────────────┐
│           infrastructure/            │  SQLite · APIs · Tauri · Filesystem
│  SQLiteGameRepository · RAWGProvider  │  Adapters that implement domain ports
│  IGDBProvider · HLTBProvider          │
└──────────────────────────────────────┘
```

### Dependency Rules

- ✅ **domain/** → No dependencies (pure TypeScript)
- ✅ **application/** → Can import domain/
- ✅ **presentation/** → Can import application/ and domain/
- ✅ **infrastructure/** → Can import domain/ and application/
- ❌ **Never**: domain/ imports from any other layer
- ❌ **Never**: Circular dependencies between layers

---

## Development Phases — STRICT ORDER

> ⚠️ **CRITICAL**: Always follow this sequence. Never skip phases.

| Phase | Name | Description | Status |
|-------|------|-------------|--------|
| 00 | Project Bootstrap | Tauri + SvelteKit setup, structure, tools | Read ANTIGRAVITY.md |
| 01 | Domain Layer | Entities, value objects, ranking service, ports | Read docs/domain-model.md |
| 02 | Persistence Layer | SQLite + Drizzle schema, repositories, migrations | Read docs/domain-model.md |
| 03 | Application Use Cases | Use cases, DTOs, orchestration | Read docs/development-guide.md |
| 04 | Backup & Export | JSON snapshots, import/export | Read docs/data-backup.md |
| 05 | API Providers | RAWG, IGDB, HLTB adapters | Read docs/api-providers.md |
| 06 | UI Foundation | Svelte setup, basic components | Read docs/development-guide.md |
| 07 | UI Main Views | Lists, ranking view, filters | - |
| 08 | UI Settings | Backup management, settings | - |

**Current State:** Phase 00 (Bootstrap) needs to be completed first.

**Workflow per Phase:**
1. Read ANTIGRAVITY.md
2. Read all docs/ referenced in the phase
3. Read the phase brief in implementation-plan/
4. Create branch: `phase/XX-name`
5. Implement phase requirements
6. Run tests: `npm run test`
7. Run typecheck: `npm run typecheck`
8. Verify: `npm run tauri dev`
9. Commit with message following convention

---

## Core Business Rules

### Ranking Algorithm (MOST IMPORTANT)

```typescript
// Final score calculation
finalScore = manualRank * (owned ? 1 : 2)
// Lower score = higher priority

// Tie-breakers:
// 1. Owned games beat unowned games at equal scores
// 2. Alphabetical by title
```

**This is the heart of the project.** The ranking service in `domain/services/ranking.service.ts` must ALWAYS contain this logic and be thoroughly tested.

### Key Interfaces

#### GameRepository (Port)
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

#### GameMetadataProvider (Port)
```typescript
interface GameMetadataProvider {
  readonly name: string
  search(title: string): Promise<GameMetadata[]>
  getById(externalId: string): Promise<GameMetadata | null>
}
```

---

## TypeScript Conventions

### Configuration
- `strict: true` in tsconfig.json (mandatory)
- `noImplicitAny: true`
- `strictNullChecks: true`

### Code Style
- ✅ Prefer **functions** over classes in domain/ and application/
- ✅ Use **interfaces** for types, not classes
- ✅ Use **branded types** for value objects with invariants
- ✅ Use **Zod** for runtime validation (API responses, imports, configs)
- ❌ **Never** use `any` type
- ❌ **Never** use type assertions (`as`) unless absolutely necessary
- ❌ **Never** put business logic in UI components

### Naming
| Type | Convention |
|------|------------|
| Files | `kebab-case.ts` |
| Classes/Interfaces | `PascalCase` |
| Functions | `camelCase` |
| Variables | `camelCase` |
| Use Cases | `VerbNounUseCase` (e.g., `CalculateRankingUseCase`) |
| Tests | `*.spec.ts` or in `tests/` directory |

### File Organization
```
src/
├── domain/                    # Phase 01
│   ├── entities/              # Game.ts
│   ├── value-objects/         # ManualRank.ts, Metascore.ts
│   ├── services/              # ranking.service.ts
│   ├── ports/                 # GameRepository.ts, GameMetadataProvider.ts
│   └── types/                 # RankedGame.ts, GameList.ts
├── application/               # Phase 03
│   ├── use-cases/             # CalculateRankingUseCase.ts
│   ├── dto/                   # GameDTO.ts
│   └── services/              # Orchestration services
├── infrastructure/            # Phases 02, 04, 05
│   ├── database/
│   │   ├── sqlite/
│   │   │   └── schema.ts      # Drizzle schema
│   │   ├── migrations/        # Drizzle migration files
│   │   └── repositories/      # SQLiteGameRepository.ts
│   ├── api/
│   │   ├── rawg/
│   │   │   └── RAWGProvider.ts
│   │   ├── igdb/
│   │   │   └── IGDBProvider.ts
│   │   └── hltb/
│   │       └── HLTBProvider.ts
│   ├── tauri/                 # Tauri-specific integrations
│   └── filesystem/            # Backup, export/import
├── presentation/              # Phases 06, 07, 08
│   ├── components/
│   ├── stores/
│   ├── pages/
│   ├── dnd/
│   └── styles/
├── shared/                    # Shared utilities
│   ├── utils/
│   ├── constants/
│   └── types/
└── tests/
    ├── domain/
    ├── application/
    └── infrastructure/
data/
└── backups/                   # JSON snapshots
```

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Desktop Shell | Tauri | Native window, lifecycle |
| Frontend | SvelteKit (SPA mode) | UI framework |
| Styling | Tailwind CSS v4 | Utility-first CSS |
| Language | TypeScript | Primary language (strict mode) |
| Database | SQLite | Local persistence |
| ORM | Drizzle ORM | Type-safe SQL, migrations |
| Validation | Zod | Runtime validation |
| Testing | Vitest | Unit & integration tests |
| Drag & Drop | SortableJS | Simple, robust DnD |
| Rust | Tauri only | 90% TS / 10% Rust target |

### Package Commands
```bash
npm run tauri dev          # Start development server
npm run tauri build        # Build for production
npm run test               # Run all tests once
npm run test:watch         # Run tests in watch mode
npm run test:ui            # Run tests with Vitest UI
npm run typecheck           # TypeScript type checking
```

---

## Testing Strategy

### Priority Order
1. **Domain ranking logic** — Highest priority, always tested
2. **Use cases** — Test orchestration with mocked ports
3. **Repository integration** — SQLite in-memory tests
4. **API adapters** — Mocked network responses
5. **UI components** — Interaction and rendering tests

### Test File Locations
- Co-located: `*.spec.ts` next to implementation file
- Or in: `src/tests/<layer>/<module>.spec.ts`

### Test Examples

#### Ranking Service Test
```typescript
// tests/domain/ranking.spec.ts
import { rankGames } from '../../domain/services/ranking.service'
import { makeGame } from '../test-fixtures'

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

## Data Safety Rules

### Backups
- Always create JSON snapshot before SQLite migration
- Always create JSON snapshot before bulk import
- Snapshots stored in `data/backups/`
- Keep last 30 snapshots (auto-rotate)
- `.gitignore` must NOT ignore `data/backups/*.json` (user choice to commit)

### Validation
- Validate all imported JSON with Zod before database operations
- Validate all API responses with Zod
- Validate all external data with Zod

---

## Drag & Drop Guidelines

> ⚠️ **DnD is complex. Start simple.**

- Use SortableJS in minimal mode
- No complex multi-list sync initially
- No virtualization until necessary
- No fancy animations in v1
- Prioritize accessibility from day one
- Update `manualRank` based on position in list

---

## Git Conventions

### Branching
- Phase branches: `phase/XX-name` (e.g., `phase/00-bootstrap`)
- Feature branches: `feature/short-description`
- Fix branches: `fix/short-description`

### Commits
```
Format: <type>(<scope>): <message>

Types: feat, fix, docs, chore, refactor, test, build
Scopes: domain, application, infrastructure, presentation, shared

Examples:
- feat(domain): add Game entity with value objects
- test(domain): add ranking service unit tests
- build: configure Tauri + SvelteKit project
- chore: set up project structure and tooling
```

### Pull Requests
- One phase per PR (unless phase is very small)
- PR title: `[Phase XX] Description`
- PR must pass all tests
- PR must pass typecheck
- PR must be reviewable (< 500 lines changed ideally)

---

## What to Avoid (Anti-Patterns)

| Anti-Pattern | Why | Alternative |
|--------------|-----|-------------|
| Business logic in UI | Breaks separation of concerns | Put in domain/ or application/ |
| Direct API calls from use cases | Bypasses adapter pattern | Use GameMetadataProvider port |
| Rust for business logic | Double mental stack, slows development | Keep in TypeScript |
| Classes everywhere | Unnecessary complexity | Prefer pure functions |
| CQRS / Event Sourcing | Over-engineering | Keep it simple |
| Enterprise DDD | Too complex for this scale | Use pragmatic DDD |
| Premature abstraction | Adds complexity without benefit | Add when pain is felt |
| Fancy animations early | Build robustness first | Start simple |
| `any` type | Hides bugs | Use proper types |

---

## Project Philosophy

> "**As simple as possible, but scalable enough.**"

This is a personal project. Prioritize:
1. **Maintainability** — Can you understand it in 6 months?
2. **Clarity** — Is the code easy to follow?
3. **Incremental evolution** — Can you add features without rewriting?
4. **Testable ranking logic** — The heart must be bulletproof

**Not a place for:**
- Pattern showcasing
- Over-engineering
- Enterprise architecture
- Premature optimization

---

## Quick Reference

### Essential Files to Read
| File | Purpose |
|------|---------|
| ANTIGRAVITY.md | Project manifesto, must-read |
| README.md | Project overview, stack, structure |
| docs/architecture.md | Layer design, principles |
| docs/domain-model.md | Game entity, value objects, schema |
| docs/ranking-rules.md | Ranking algorithm, edge cases, tests |
| docs/development-guide.md | Phases, conventions, stack details |
| docs/api-providers.md | GameMetadataProvider interface |
| docs/data-backup.md | Snapshot strategy |

### Implementation Plans
| Phase | File |
|-------|------|
| 00 | implementation-plan/phase-00-bootstrap.md |
| 01 | implementation-plan/phase-01-domain.md |
| 02 | implementation-plan/phase-02-persistence.md |
| 03 | implementation-plan/phase-03-use-cases.md |
| 04 | implementation-plan/phase-04-backup.md |
| 05 | implementation-plan/phase-05-api-providers.md |
| 06 | implementation-plan/phase-06-ui-foundation.md |
| 07 | implementation-plan/phase-07-ui-main-views.md |
| 08 | implementation-plan/phase-08-ui-settings.md |

---

## Agent Instructions

When working on this project:

1. **Always read ANTIGRAVITY.md first** — It's the source of truth
2. **Follow the phase order strictly** — Never skip ahead
3. **Respect layer boundaries** — domain/ must stay pure
4. **Test the ranking logic** — It's the most valuable part
5. **Keep it simple** — Every abstraction must earn its place
6. **Document assumptions** — If you make a decision, document why
7. **Ask before deviating** — If a requirement seems wrong, ask

---

## Checklist Before Starting

- [ ] Read ANTIGRAVITY.md
- [ ] Read all docs/ referenced in the phase
- [ ] Read the phase brief in implementation-plan/
- [ ] Understand the layer boundaries
- [ ] Understand the ranking algorithm
- [ ] Verify dependencies are available
- [ ] Create/checkout the correct branch

---

*Last updated: Project initialization*
*Document version: 1.0*
