# NextGame - Agent Instructions

This file contains instructions for AI agents working on the NextGame project.

## Project Overview

NextGame is a lightweight, offline-first desktop application for managing and prioritizing video game backlogs. It uses Tauri for the desktop shell and SvelteKit for the frontend.

## Build Plan

The `_build_plan/` folder contains the initial PRD and per-milestone prompts used to scaffold this codebase during its initial build-out phase. These files are **temporary** — they exist for documentation and guidance only. They are **not** functional: no code, configuration, or runtime logic in this codebase should import, reference, or depend on anything inside `_build_plan/`.

Do not treat `_build_plan/` as long-living documentation for the codebase. The codebase will evolve past the assumptions and decisions captured here. Once the initial milestones are complete, this folder is expected to be deleted.

## Development Workflow

The project is divided into 9 phases that must be completed in order:
- Phase 00: Project Bootstrap
- Phase 01: Domain Layer
- Phase 02: Persistence Layer
- Phase 03: Application Use Cases
- Phase 04: Backup & Export
- Phase 05: API Providers
- Phase 06: UI Foundation
- Phase 07: UI Main Views
- Phase 08: UI Settings

Each phase has its own PRD in `docs/PRD/phase-XX-*/PRD.md` and implementation brief in `implementation-plan/phase-XX-*.md`.

## Architecture

The project follows a clean architecture with four main layers:
- `domain/`: Pure business logic, zero dependencies
- `application/`: Use cases and orchestration
- `infrastructure/`: Database, APIs, filesystem
- `presentation/`: SvelteKit UI components

Dependency rules:
- `domain/` → No dependencies
- `application/` → Can import domain/
- `presentation/` → Can import application/ and domain/
- `infrastructure/` → Can import domain/ and application/
- Never: domain/ imports from any other layer
- Never: Circular dependencies

## Key Business Rule

The ranking algorithm is the heart of the project:
```typescript
finalScore = manualRank * (owned ? 1 : 2)
// Lower score = higher priority
```

Tie-breakers:
1. Owned games beat unowned games at equal scores
2. Alphabetical by title

This logic MUST be in `domain/services/ranking.service.ts` and thoroughly tested.

## Getting Started

1. Read `docs/README.md` for documentation structure
2. Read `docs/REFERENCE/project.md` for project goals
3. Read `docs/REFERENCE/architecture.md` for layer structure
4. Read `docs/REFERENCE/ranking-rules.md` for the core algorithm
5. Check the current phase PRD in `docs/PRD/phase-XX-*/PRD.md`

## Commands

```bash
npm run tauri dev          # Start development server
npm run tauri build        # Build for production
npm run test               # Run all tests
npm run test:watch         # Run tests in watch mode
npm run typecheck          # TypeScript type checking
```

## Important Notes

- Always follow the phase order strictly
- Respect layer boundaries
- Test the ranking logic thoroughly
- Keep domain/ pure (zero dependencies)
