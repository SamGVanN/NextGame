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

| Tool | Minimum | Needed for |
|------|---------|------------|
| Node.js | 22.12 | SvelteKit, Vite, Vitest |
| npm | 10 | Installing dependencies, running scripts |
| Rust (stable) + cargo | latest stable | Tauri desktop shell |
| Tauri system dependencies | — | WebView, GTK, linker (desktop build only) |

Node.js and npm are declared in `package.json` (`engines`). The frontend, type checking, and tests work **without Rust**; Rust is only required to launch or build the desktop application.

#### Linux — Fedora

```bash
sudo dnf install webkit2gtk4.1-devel gtk3-devel \
  libappindicator-gtk3-devel librsvg2-devel openssl-devel \
  curl wget file
sudo dnf group install "c-development"
```

#### Linux — Debian / Ubuntu

```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

#### macOS

```bash
xcode-select --install
```

#### Windows

- **Microsoft C++ Build Tools**, with the "Desktop development with C++" workload.
- **WebView2 runtime** (already included in Windows 10 1803+ and Windows 11).

### Install Rust

```bash
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
source "$HOME/.cargo/env"   # or restart the terminal
rustup default stable
```

### Verify the toolchain

```bash
node -v          # v22.12 or newer
npm -v           # v10 or newer
rustc --version
cargo --version
npx tauri info   # reports missing Tauri system dependencies
```

`npx tauri info` is the fastest way to diagnose a Tauri environment: it lists the detected Node/Rust versions, WebKit/GTK libraries, and the active configuration.

### First-time setup

```bash
npm install
```

### Launch in development

```bash
npm run tauri dev
```

This starts the Vite dev server on <http://localhost:5173> (via `beforeDevCommand`) and opens the NextGame desktop window. Frontend changes are hot-reloaded; Rust changes trigger a rebuild.

To work on the UI without the desktop shell (no Tauri APIs):

```bash
npm run dev
```

### Quality checks

```bash
npm run typecheck    # tsc --noEmit
npm run test         # vitest run
npm run check        # typecheck + tests
npm run test:watch   # watch mode
npm run test:ui      # Vitest UI
```

These must pass before committing. They do not require Rust.

### Build

#### Frontend only

```bash
npm run build        # vite build -> build/
```

This produces the static assets that Tauri embeds. It is the quickest way to verify that the SvelteKit/TypeScript code compiles.

#### Full desktop application

```bash
npm run tauri build
```

Tauri runs `beforeBuildCommand` (`npm run build`) before compiling Rust, then bundles the application. The first Rust build downloads and compiles the whole dependency tree, so it can take several minutes.

To verify that the Rust side compiles without producing installers (faster, and does not require packaging tools):

```bash
npm run tauri build -- --no-bundle
```

For a faster non-optimized build:

```bash
npm run tauri build -- --debug
```

#### Build outputs

| Artifact | Location |
|----------|----------|
| Frontend assets | `build/` |
| Raw binary | `src-tauri/target/release/nextgame` |
| Linux packages | `src-tauri/target/release/bundle/deb/`, `rpm/`, `appimage/` |
| macOS app | `src-tauri/target/release/bundle/macos/`, `dmg/` |
| Windows installers | `src-tauri/target/release/bundle/msi/`, `nsis/` |

> The desktop build embeds the frontend from `build.frontendDist` in `src-tauri/tauri.conf.json`. It must point to `../build`, matching `@sveltejs/adapter-static`.

### Troubleshooting

| Symptom | Fix |
|---------|-----|
| `webkit2gtk-4.1: not installed` | Install the Linux dependencies for your distribution (see above). |
| `rustc: not installed` or `cargo: command not found` | Install Rust with `rustup`, then run `source "$HOME/.cargo/env"` or restart the terminal. |
| `failed to run 'cargo metadata'` | Cargo is not on `PATH`; fix the Rust installation first. |
| `The frontendDist configuration is set to "../build" but this path doesn't exist` | Run `npm run build` first, or use `npm run tauri build` which runs it automatically. |
| Build fails on a missing `src-tauri/icons/icon.png` | Tauri needs an icon set. Generate it with `npx tauri icon path/to/icon.png` (source must be at least 1024×1024). |
| Bundling fails on a missing packaging tool (`rpmbuild`, `dpkg-deb`, `linuxdeploy`) | Verify compilation with `--no-bundle`, or limit the targets: `npm run tauri build -- --bundles deb`. |
| Window is blank in production | Make sure `build.frontendDist` is correct and that `npm run build` completed successfully. |
| `npm run tauri dev` opens a blank window | Check that Vite is listening on port 5173 and that `build.devUrl` matches it. |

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
