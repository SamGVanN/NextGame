# Milestone 02 — Persistence Layer

You are entering plan mode to plan and then build milestone 02 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- Read milestone 00 folder (`@_build_plan/milestones/00-phase-00-bootstrap/milestone-log.md`) to understand the project setup.
- Read milestone 01 folder (`@_build_plan/milestones/01-phase-01-domain/milestone-log.md`) to understand the domain layer.

## Your task

1. Plan the implementation for **only** milestone 02 (Persistence Layer) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 02's scope.
3. Verify your work against the "Done when" criteria for milestone 02 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/02-phase-02-persistence/milestone-log.md`).

## Key requirements for Milestone 02

- Set up Drizzle ORM with `better-sqlite3` driver
- Create Drizzle schema in `src/infrastructure/database/schema.ts` for:
  - `games` table with all fields from the Game entity
  - `apiCache` table for caching API results (id, provider, query, data, cachedAt, expiresAt)
- Implement `SQLiteGameRepository` in `src/infrastructure/database/repositories/SQLiteGameRepository.ts` that implements the `GameRepository` port
- Set up database connection with singleton pattern for SQLite
- Create Drizzle migrations to generate the database tables
- Create integration tests in `src/tests/infrastructure/database/` using in-memory SQLite

## Constraints

- Do NOT add any business logic in the repositories (keep it in domain/)
- Do NOT implement backup functionality (will be in milestone 04)
- Do NOT call any external APIs
- Do NOT add any UI
- Infrastructure layer can import domain/ and application/ but NOT presentation/

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.