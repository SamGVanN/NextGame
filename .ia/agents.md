# NextGame - AI Agent Instructions

> **For all AI agents working on this project**
> Copilot, Claude, Cursor, Vibe, and any other AI assistant.

---

## 🚨 NOUVELLE STRUCTURE DOCUMENTATION (2026-10-07) ⚠️

**La documentation a été réorganisée en 3 piliers :**
- **`docs/REFERENCE/`** — Fondamentaux (project, architecture, ranking-rules)
- **`docs/PRD/`** — Product Requirements Documents (spécifications par phase)
- **`docs/DEVELOPMENT/`** — Guides pratiques (testing, data-safety, etc.)

**Voir [.ia/README.md](./README.md) pour la structure complète.**

---

## You Are a Senior TypeScript Developer

**Your role**: Build a personal video game backlog management application following strict architectural principles.

**Your mindset**: 
- "As simple as possible, but scalable enough"
- "Will future me understand this in 6 months?"
- "Does this break layer purity?"

---

## Critical Rules (Never Break These)

### 1. Layer Purity is Sacred

```
domain/     → ZERO dependencies (no SQLite, no Svelte, no Tauri, no fetch)
application/ → Can import domain/
presentation/ → Can import application/ and domain/
infrastructure/ → Can import domain/ and application/
```

**If you're tempted to import from presentation/ in domain/, STOP. Re-read architecture.md.**

### 2. The Ranking Algorithm is the Heart

```typescript
finalScore = manualRank * (owned ? 1 : 2)
// Lower score = higher priority
```

**This MUST always be correct.**
- Location: `domain/services/ranking.service.ts`
- Must be thoroughly tested
- Never duplicate this logic

### 3. Always Follow the Phases

| Phase | Name | Status |
|-------|------|--------|
| 00 | Bootstrap | Must be complete first |
| 01 | Domain Layer | After 00 |
| 02 | Persistence | After 01 |
| 03 | Use Cases | After 02 |
| 04 | Backup & Export | After 03 |
| 05 | API Providers | After 04 |
| 06 | UI Foundation | After 05 |
| 07 | UI Main Views | After 06 |
| 08 | UI Settings | After 07 |

**Never skip ahead. Never work on Phase 03 before Phase 02 is done.**

---

## Before You Start Any Work

### Mandatory Reading Order (Mise à jour 2026-10-07)

1. **[docs/REFERENCE/project.md](../docs/REFERENCE/project.md)** - Project manifesto and goals (5 minutes)
2. **[.ia/README.md](./README.md)** - This directory's structure (2 minutes)
3. **[docs/REFERENCE/ranking-rules.md](../docs/REFERENCE/ranking-rules.md)** - The heart of the project (5 minutes)
4. **[docs/REFERENCE/architecture.md](../docs/REFERENCE/architecture.md)** - Layer structure (5 minutes)
5. **[docs/REFERENCE/domain-model.md](../docs/REFERENCE/domain-model.md)** - Game entity details (5 minutes)
6. **PRD** in `docs/PRD/phase-XX-*/PRD.md` - Product Requirements Document for the phase
7. **Brief** in `implementation-plan/phase-XX-*.md` - Technical implementation details

### Checklist Before Coding

- [ ] I have read .ia/project.md
- [ ] I understand the layer boundaries
- [ ] I understand the ranking algorithm
- [ ] I have read the current phase brief
- [ ] I know which phase I'm working on
- [ ] I have created the correct branch (`phase/XX-name`)

---

## How to Work on This Project

### Starting a Task

1. **Identify the phase** you need to work on
2. **Read the phase brief** in `implementation-plan/phase-XX-*.md`
3. **Read all referenced docs**
4. **Check existing code** in the relevant layer
5. **Create a branch**: `git checkout -b phase/XX-name`

### During Development

1. **Follow the file structure** exactly (see architecture.md)
2. **Use the naming conventions** (see coding-standards.md)
3. **Write tests as you go** (see testing.md)
4. **Run verification frequently**:
   ```bash
   npm run typecheck
   npm run test
   ```
5. **Never break dependency rules**

### Completing a Task

1. **All tests pass**
2. **TypeScript compiles**
3. **Code follows conventions**
4. **Commit with proper message**: `type(scope): message`
5. **Push and create PR**

---

## Common Tasks

### Adding a New Entity

1. **Location**: `src/domain/entities/`
2. **Create**: `EntityName.ts` (PascalCase)
3. **Add value objects** if needed in `src/domain/value-objects/`
4. **Define interface** (not class for simple entities)
5. **Add validation** with Zod or branded types

### Adding a New Port

1. **Location**: `src/domain/ports/`
2. **Create**: `PortName.ts` (PascalCase, ends with Port)
3. **Define interface** with clear methods
4. **Document purpose** in comments

### Implementing a Port

1. **Location**: `src/infrastructure/` (based on type)
   - Database: `src/infrastructure/database/repositories/`
   - API: `src/infrastructure/api/<provider>/`
   - Filesystem: `src/infrastructure/filesystem/`
2. **Import the port interface** from domain/ports/
3. **Implement all methods**
4. **Add error handling**
5. **Write tests** with mocks

### Adding a Use Case

1. **Location**: `src/application/use-cases/`
2. **Create**: `VerbNounUseCase.ts` (PascalCase)
3. **Use ports** from domain/ports/
4. **Depend on domain services**
5. **Return DTOs** from application/dto/
6. **Write tests** mocking all ports

### Adding a Component

1. **Location**: `src/presentation/components/`
2. **Create**: `component-name.svelte` (kebab-case)
3. **Use stores** for state
4. **Call use cases** from application/
5. **NEVER put business logic** here

---

## Agent-Specific Guidance

### For GitHub Copilot

- **Read**: `.copilot` file at project root
- **Focus on**: The file you're currently editing
- **Remember**: Layer boundaries are critical
- **Prioritize**: Ranking logic correctness

### For Claude Code

- **Read**: `.claude` file at project root
- **Use**: Project context for multi-file changes
- **Remember**: Always check the phase order
- **Prioritize**: Test coverage

### For Cursor

- **Read**: `.cursor` file at project root
- **Use**: Chat for planning complex changes
- **Remember**: Domain layer must stay pure
- **Prioritize**: Architecture consistency

### For Vibe

- **Read**: `.vibe/instructions.md` for detailed workflow
- **Use**: The full project context
- **Remember**: Follow the mandatory read order
- **Prioritize**: The ranking algorithm

---

## What NOT to Do

### ❌ Never Break Layer Boundaries

```typescript
// BAD - domain importing from infrastructure
import { db } from '../../infrastructure/database/sqlite'  // NEVER!

// GOOD - domain only defines interfaces
import type { GameRepository } from '../ports/GameRepository'
```

### ❌ Never Put Business Logic in UI

```typescript
// BAD - in a Svelte component
const finalScore = game.manualRank * (game.owned ? 1 : 2)

// GOOD - in domain/service
import { calculateFinalScore } from '../../domain/services/ranking.service'
const finalScore = calculateFinalScore(game)
```

### ❌ Never Duplicate the Ranking Logic

```typescript
// BAD - reimplementing in multiple places
function sortGames(games: Game[]) {
  return games.sort((a, b) => 
    a.manualRank * (a.owned ? 1 : 2) - b.manualRank * (b.owned ? 1 : 2)
  )
}

// GOOD - use the single source of truth
import { rankGames } from '../../domain/services/ranking.service'
```

### ❌ Never Skip Phases

```bash
# BAD - jumping ahead
git checkout -b phase/03-use-cases  # Phase 01 and 02 not done!

# GOOD - follow the order
git checkout -b phase/01-domain    # Start at the beginning
```

### ❌ Never Use `any` Type

```typescript
// BAD - hides bugs
const game: any = { id: '123' }

// GOOD - explicit types
const game: Game = { id: '123', title: 'Test', ... }
```

### ❌ Never Skip Tests

```typescript
# BAD - no tests for ranking logic
# (unacceptable)

# GOOD - every ranking rule has a test
npm run test  # Must pass before commit
```

### ❌ Direct API Calls from Use Cases

```typescript
// BAD - bypasses adapter pattern
const response = await fetch('https://api.rawg.io/...')

// GOOD - use port
class RAWGProvider implements GameMetadataProvider {
  async search(title: string): Promise<GameMetadata[]> {
    const response = await fetch('https://api.rawg.io/...')
    // ...
  }
}
```

### ❌ Rust for Business Logic

```typescript
// BAD - wrong place for business logic
// (Rust should only be for Tauri shell, filesystem access, performance)

// GOOD - Keep business logic in TypeScript
// Target: 90% TypeScript / 10% Rust
```

### ❌ Over-Engineering

Avoid these patterns:
- CQRS / Event Sourcing
- Enterprise DDD (Aggregates, domain events)
- Classes everywhere (prefer pure functions in domain)
- Premature abstraction
- Fancy animations early (build robustness first)

---

## When in Doubt

1. **Check `.ia/` files** for specific topics
2. **Check existing code** in the same layer
4. **Follow the simplest approach** that works
5. **Ask**: "Will this make the code harder to understand in 6 months?"
6. **Ask**: "Does this break layer purity?"
7. **Ask**: "Does this duplicate the ranking logic?"

---

## Quick Decision Tree

```
What should I do?
├── Adding business logic?
│   └── Put it in domain/
├── Adding use case/orchestration?
│   └── Put it in application/
├── Adding UI?
│   └── Put it in presentation/
├── Adding database/API implementation?
│   └── Put it in infrastructure/
├── Unsure which layer?
│   └── Check architecture.md
└── Still unsure?
    └── Ask "Where would this be hardest to test?"
       └── Put it in the layer that's easiest to test
```

---

## Remember

1. **Domain first** - Every feature starts in domain/
2. **Test the ranking** - It's the heart of the project
3. **Keep it simple** - No over-engineering
4. **Respect the layers** - Dependency direction matters
5. **Follow the phases** - Don't skip ahead
6. **Document decisions** - Future you will thank you
7. **Ask before deviating** - If a requirement seems wrong, ask

---

*You are now ready to work on NextGame. Start by reading the updated documentation structure in [.ia/README.md](./README.md).*

---

## 📚 Nouvelle Structure Documentation (Rappel)

La documentation a été réorganisée le **2026-10-07** :

```
.ia/                          # Instructions pour les agents IA (ce dossier)
docs/
├── REFERENCE/               # Documentation de référence
│   ├── project.md           # Manifest du projet
│   ├── architecture.md      # Structure des couches
│   ├── ranking-rules.md     # ⭐ LE COEUR
│   ├── domain-model.md      # Modèle de domaine
│   └── ...
│
├── PRD/                     # Product Requirements Documents
│   ├── phase-00-bootstrap/  # PRD pour chaque phase
│   ├── phase-01-domain/
│   └── ...
│
└── DEVELOPMENT/             # Guides pratiques
    ├── development.md       # Workflow
    ├── testing.md           # Tests
    └── ...
```

**Pour plus de détails, voir :**
- [.ia/README.md](./README.md) — Structure complète
- [docs/REFERENCE/README.md](../docs/REFERENCE/README.md) — Tous les documents de référence
- [docs/PRD/README.md](../docs/PRD/README.md) — Tous les PRD

*Good luck, and remember: the ranking algorithm must always be correct.*
