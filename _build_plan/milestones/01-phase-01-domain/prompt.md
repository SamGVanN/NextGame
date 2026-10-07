# Milestone 01 — Domain Layer

You are entering plan mode to plan and then build milestone 01 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- Read milestone 00 folder (`@_build_plan/milestones/00-phase-00-bootstrap/milestone-log.md`) to understand what has already been built.

## Your task

1. Plan the implementation for **only** milestone 01 (Domain Layer) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 01's scope.
3. Verify your work against the "Done when" criteria for milestone 01 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/01-phase-01-domain/milestone-log.md`).

## Key requirements for Milestone 01

- Create `Game` entity in `src/domain/entities/Game.ts` with all properties from the data model
- Create Value Objects in `src/domain/value-objects/`:
  - `ManualRank.ts` (1-N, validation)
  - `Metascore.ts` (0-100, validation)
  - `Platform.ts` (enum: PC, PS5, Xbox Series X, Switch, etc.)
  - `Source.ts` (enum: Steam, Battle.net, Epic, GOG, Physical, etc.)
  - `GameStatus.ts` (enum: À faire, En cours, Terminé, DNF, Abandonné, En pause)
  - `GameMode.ts` (enum: Solo, Multijoueur, Coop, PvP, PvE, PvP/PvE)
  - `Genre.ts` (enum: Action, Arcade, FPS, RPG, Aventure, Stratégie, etc.)
  - `Duration.ts` (object: { main?: number, completionist?: number, all?: number })
- Create ports in `src/domain/ports/`:
  - `GameRepository.ts` (interface with findAll, findById, findByOwned, save, saveAll, delete, deleteAll)
  - `GameMetadataProvider.ts` (interface with name, search, getById)
- Create types in `src/domain/types/`:
  - `RankedGame.ts` (Game + finalScore)
  - `GameList.ts` (if needed)
- Implement `ranking.service.ts` in `src/domain/services/` with:
  - Algorithm: `finalScore = manualRank * (owned ? 1 : 2)`
  - Sort by finalScore ascending
  - Tie-breakers: 1. owned (true > false), 2. title (alphabetical)
- Create comprehensive unit tests in `src/tests/domain/` for the ranking service (100% coverage)

## Constraints

- ZERO dependencies in domain/ layer (no SQLite, no Svelte, no Tauri, no fetch)
- Do NOT implement any ports (implementations go in infrastructure/)
- Do NOT add any application logic (use cases go in application/)
- Do NOT add any UI
- Domain layer must remain pure TypeScript with no side effects

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.