# NextGame - Development Workflow

## Development Phases

> **⚠️ CRITICAL: Always follow this sequence. Never skip phases.**

### Simplified Phase Overview

> **Do NOT start with the UI.** Always follow this sequence:

1. **Phase 1 — Domain** (pure TypeScript, zero dependencies)
2. **Phase 2 — Persistence** (SQLite + Drizzle + repositories)
3. **Phase 3 — External APIs** (GameMetadataProvider + adapters)
4. **Phase 4 — UI** (SvelteKit + drag & drop + filters)

Every new feature follows the same order: domain → application → infrastructure → presentation.

### Detailed Phases

The project is divided into 9 detailed phases that must be completed in order.

| Phase | Name | Description | Status |
|-------|------|-------------|--------|
| 00 | Project Bootstrap | Tauri + SvelteKit setup, structure, tools | See .ia/ files |
| 01 | Domain Layer | Entities, value objects, ranking service, ports | Read docs/domain-model.md |
| 02 | Persistence Layer | SQLite + Drizzle schema, repositories, migrations | Read docs/domain-model.md |
| 03 | Application Use Cases | Use cases, DTOs, orchestration | Read docs/development-guide.md |
| 04 | Backup & Export | JSON snapshots, import/export | Read docs/data-backup.md |
| 05 | API Providers | RAWG, IGDB, HLTB adapters | Read docs/api-providers.md |
| 06 | UI Foundation | Svelte setup, basic components | Read docs/development-guide.md |
| 07 | UI Main Views | Lists, ranking view, filters | - |
| 08 | UI Settings | Backup management, settings | - |

**Current State**: Phase 00 (Bootstrap) needs to be completed first.

---

## Phase Workflow

### Starting a Phase

1. **Read the phase brief** in `implementation-plan/phase-XX-*.md`
2. **Read all referenced docs** (see the "Read" column above)
3. **Understand the requirements** completely before coding
4. **Create a branch**: `git checkout -b phase/XX-name`

### During a Phase

1. **Follow the file structure** exactly as defined in [architecture.md](./architecture.md)
2. **Use the naming conventions** from [coding-standards.md](./coding-standards.md)
3. **Write tests as you go** (see [testing.md](./testing.md))
4. **Run verification frequently**:
   ```bash
   npm run typecheck    # Must pass before any commit
   npm run test         # Must pass before any commit
   ```
5. **Respect layer boundaries** - Never break dependency rules

### Completing a Phase

1. ✅ All tests pass
2. ✅ TypeScript compilation succeeds (`npm run typecheck`)
3. ✅ `npm run tauri dev` works (if applicable to the phase)
4. ✅ Code review ready (< 500 lines changed ideally)
5. **Commit** with message following the convention
6. **Ready for review**

---

## Development Environment

### Prerequisites

Verify these are installed **before starting any work**:

- Node.js 20+ 
- Rust stable + cargo
- npm

### Setup Commands

```bash
# First time setup (when project is bootstrapped):
npm install

# Start development server:
npm run tauri dev
```

### Verification Commands

```bash
# Must pass before any commit
npm run typecheck
npm run test

# Use during development
npm run test:watch   # Watch mode
npm run test:ui      # Vitest UI

# Full build
npm run build
npm run tauri build
```

---

## Adding a New Feature

Follow this order (same as phase order):

1. **Start with domain/**
   - Define entities
   - Define value objects
   - Implement pure business logic in services
   - Define ports/interfaces if needed

2. **Add use cases in application/**
   - Implement orchestration
   - Use domain ports
   - Convert between domain objects and DTOs

3. **Implement adapters in infrastructure/**
   - Create repository implementations
   - Create API provider implementations
   - Implement file system operations

4. **Add UI in presentation/**
   - Create Svelte components
   - Use stores for state management
   - Call use cases, NEVER recalculate business logic

---

## Adding a New API Provider

1. **Create file**: `infrastructure/api/<provider>/<Provider>Provider.ts`
2. **Implement interface**: `GameMetadataProvider` from domain/ports/
3. **Add configuration**: API keys in a config file
4. **Write tests**: With mocked network responses
5. **Register**: In the dependency injection or factory

### Example Structure

```typescript
// infrastructure/api/rawg/RAWGProvider.ts
import type { GameMetadataProvider, GameMetadata } from '../../../domain/ports/GameMetadataProvider'

export class RAWGProvider implements GameMetadataProvider {
  readonly name = 'RAWG'

  async search(title: string): Promise<GameMetadata[]> {
    // Implement search using RAWG API
  }

  async getById(externalId: string): Promise<GameMetadata | null> {
    // Implement get by ID
  }
}
```

---

## Drag & Drop Guidelines

> ⚠️ **DnD is deceptively complex. Start simple.**

- Use SortableJS in minimal mode
- No complex multi-list sync at first
- No virtualization until proven necessary
- No fancy animations in v1
- Prioritize accessibility from day one
- Update `manualRank` based on position in list

---

## Adding a New Use Case

1. **Create file**: `application/use-cases/<VerbNoun>UseCase.ts`
2. **Define inputs**: Using DTOs from application/dto/
3. **Use ports**: From domain/ports/
4. **Return results**: Using domain types or DTOs
5. **Test thoroughly**: Mock all ports

### Example Structure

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

---

## Decision Making

### When in Doubt

1. Check the relevant file in `.ia/` for specific topics
2. Check existing code in the same layer
4. Follow the **simplest approach** that works
5. Ask: "Will this make the code harder to understand in 6 months?"

### Guidelines

- **Start simple**: Add complexity only when necessary
- **Respect layers**: Never break dependency rules
- **Test first**: Write tests for domain logic before implementation
- **Document decisions**: Add comments explaining "why", not "what"
- **Ask before deviating**: If a requirement seems wrong, ask

---

## Common Questions

### Which phase should I start with?
- **Always start with Phase 00** if not complete
- **Then proceed in order**: 00 → 01 → 02 → 03 → ...
- **Never skip**: Each phase depends on the previous one

### Can I work on multiple phases at once?
- **No**: Complete one phase before starting the next
- **Exception**: Very small phases can be grouped

### What if I find a bug in a previous phase?
1. Create a fix branch: `fix/short-description`
2. Fix the issue in the relevant phase
3. Verify all tests still pass
4. Merge before continuing

---

*See [architecture.md](./architecture.md) for layer structure*
*See [ranking-rules.md](./ranking-rules.md) for the core algorithm*
*See [git.md](./git.md) for Git conventions*
