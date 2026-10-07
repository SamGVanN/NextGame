# NextGame - Architecture

## Architecture Overview

NextGame uses a **Hexagonal/Onion architecture** (simplified) with clear layer separation.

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

---

## Dependency Rules

### ✅ Allowed Dependencies

| Layer | Can Import |
|-------|------------|
| **domain/** | Nothing (pure TypeScript) |
| **application/** | domain/ |
| **presentation/** | application/, domain/ |
| **infrastructure/** | domain/, application/ |

### ❌ Forbidden Dependencies

- **NEVER**: domain/ imports from any other layer
- **NEVER**: Circular dependencies between layers
- **NEVER**: presentation/ imports from infrastructure/
- **NEVER**: application/ imports from presentation/ or infrastructure/

---

## File Organization

```
src/
├── domain/                    # Phase 01 - Pure business logic
│   ├── entities/              # Game.ts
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
```

---

## Rust & Tauri Usage

Use Rust ONLY for:
- Tauri shell (window lifecycle)
- Native filesystem access if needed
- Future performance optimizations

**Target: 90% TypeScript / 10% Rust for v1 and v2.**
Do not move business logic to Rust prematurely.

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

---

## Key Ports (Interfaces)

These are the contracts between layers. Infrastructure implements them, domain and application consume them.

### GameRepository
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

### GameMetadataProvider
```typescript
interface GameMetadataProvider {
  readonly name: string
  search(title: string): Promise<GameMetadata[]>
  getById(externalId: string): Promise<GameMetadata | null>
}
```

---

## Architecture Principles

1. **Separation of Concerns**: Each layer has a single responsibility
2. **Dependency Inversion**: High-level modules don't depend on low-level modules
3. **Ports & Adapters**: Domain defines interfaces, infrastructure implements them
4. **Pure Domain**: Business logic is framework-agnostic
5. **Testability**: Easy to test each layer in isolation

---

*See [ranking-rules.md](./ranking-rules.md) for the core business logic*
*See [development.md](./development.md) for the implementation workflow*
