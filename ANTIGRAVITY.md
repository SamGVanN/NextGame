# ANTIGRAVITY.md

## Project Overview

NextGame is a lightweight, offline-first desktop application to manage and prioritize a personal video game backlog. It replaces an Excel XLSM workflow.

**Goals:** local-first · portable · cross-platform · lightweight · no auth · no cloud

**Stack:** Tauri · SvelteKit · TypeScript · SQLite · Drizzle ORM · Zod · Vitest · Tailwind

---

## Development Phases — RESPECT THIS ORDER

> ⚠️ Do NOT start with the UI. Always follow this sequence:

```
Phase 1 — Domain (pure TypeScript, zero dependencies)
Phase 2 — Persistence (SQLite + Drizzle + repositories)
Phase 3 — External APIs (GameMetadataProvider + adapters)
Phase 4 — UI (SvelteKit + drag & drop + filters)
```

Every new feature follows the same order: domain → application → infrastructure → presentation.

---

## Architecture Rules

The project follows a simplified Hexagonal / Onion Architecture.

**Dependency direction:**
```
presentation → application → domain
infrastructure          → domain / application
```

### `domain/`
- Entities, value objects, business rules, ranking algorithms
- Ports / interfaces (contracts, no implementation)
- Must NOT import: SQL, fetch, Svelte, Tauri, any framework

### `application/`
- Use cases, DTOs, orchestration
- Consumes domain ports, does NOT implement them
- Naming: `VerbNounUseCase` (e.g. `CalculateRankingUseCase`)

### `infrastructure/`
- SQLite repositories (implement `GameRepository`)
- API adapters (implement `GameMetadataProvider`)
- Tauri integration, filesystem access

### `presentation/`
- Svelte components, pages, stores, drag & drop, filters
- Calls use cases, never recalculates business logic directly

---

## Core Business Rules

### Final Ranking Formula

```ts
finalScore = manualRank * (owned ? 1 : 2)
// Lower score = higher priority
```

Tie-breaker: owned games beat unowned games at equal scores.
Secondary tie-breaker: alphabetical by title.

> This is the most valuable part of the project. Always keep ranking logic in `domain/services/ranking.service.ts`. Always test it.

---

## Key Interfaces — Never Skip These

### GameMetadataProvider

```ts
interface GameMetadataProvider {
  readonly name: string
  search(title: string): Promise<GameMetadata[]>
  getById(externalId: string): Promise<GameMetadata | null>
}
```

Always implement a new API as an adapter of this interface. Never call external APIs directly from use cases or UI.

### GameRepository

```ts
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

---

## TypeScript Rules

- `strict: true` always
- No `any`
- Prefer pure functions in domain and application layers
- Prefer interfaces over classes where possible
- Use branded types for value objects with invariants
- Validate all external data with Zod (API responses, imports, configs)

---

## Testing Priorities

1. **Domain ranking logic** — highest priority, always tested
2. **Use cases** — test orchestration with mocked ports
3. **Repository integration** — SQLite in-memory tests

Run with: `npm run test`

---

## Rust / Tauri Usage

Use Rust ONLY for:
- Tauri shell (window lifecycle)
- Native filesystem access if needed
- Future performance optimizations

**Target: 90% TypeScript / 10% Rust for v1 and v2.**
Do not move business logic to Rust prematurely.

---

## Drag & Drop — Complexity Warning

> ⚠️ DnD is deceptively complex. Start simple.

- Use SortableJS in minimal mode
- No complex multi-list sync at first
- No virtualization until proven necessary
- No fancy animations in v1
- Accessibility matters from day one

---

## Data Safety Rules

- Always create a JSON snapshot before any SQLite migration
- Always create a JSON snapshot before any bulk import
- Snapshots go in `data/backups/`
- Validate all imported JSON with Zod before touching the database
- Keep the last 30 snapshots (rotate automatically)

---

## What to Avoid

| Anti-pattern | Why |
|-------------|-----|
| Business logic in UI components | Breaks separation of concerns |
| Direct API calls from use cases | Bypasses the adapter pattern |
| Rust for business logic | Double mental stack, slows everything |
| Classes everywhere | Prefer pure functions in domain |
| CQRS / Event Sourcing | Over-engineering for this project |
| Enterprise DDD | Aggregates, domain events not needed here |
| Premature abstraction | Add abstractions when you feel the pain |
| Fancy animations early | Build robustness first |

---

## Project Philosophy

> "As simple as possible, but scalable enough."

This is a personal project. Prioritize:
- Maintainability
- Clarity
- Incremental evolution
- Testable ranking logic

Not a place for pattern showcasing. Every abstraction must earn its place.

---

## Docs Index

| Document | Purpose |
|----------|---------|
| [README.md](README.md) | Project overview |
| [docs/architecture.md](docs/architecture.md) | Layer design and principles |
| [docs/domain-model.md](docs/domain-model.md) | Game entity, value objects, DB schema |
| [docs/ranking-rules.md](docs/ranking-rules.md) | Ranking algorithm + edge cases + tests |
| [docs/api-providers.md](docs/api-providers.md) | GameMetadataProvider interface + adapters |
| [docs/development-guide.md](docs/development-guide.md) | Phases, conventions, stack |
| [docs/data-backup.md](docs/data-backup.md) | Snapshot strategy, import/export |
