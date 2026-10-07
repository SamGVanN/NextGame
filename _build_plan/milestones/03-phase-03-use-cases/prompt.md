# Milestone 03 — Application Use Cases

You are entering plan mode to plan and then build milestone 03 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- Read milestone 00 folder (`@_build_plan/milestones/00-phase-00-bootstrap/milestone-log.md`) for project setup.
- Read milestone 01 folder (`@_build_plan/milestones/01-phase-01-domain/milestone-log.md`) for domain layer.
- Read milestone 02 folder (`@_build_plan/milestones/02-phase-02-persistence/milestone-log.md`) for persistence layer.

## Your task

1. Plan the implementation for **only** milestone 03 (Application Use Cases) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 03's scope.
3. Verify your work against the "Done when" criteria for milestone 03 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/03-phase-03-use-cases/milestone-log.md`).

## Key requirements for Milestone 03

- Create `CalculateRankingUseCase` in `src/application/use-cases/CalculateRankingUseCase.ts`:
  - Takes a `GameRepository` in constructor
  - Has `execute()` method that returns `Promise<RankedGame[]>`
  - Uses `ranking.service` from domain to calculate and sort games
- Create DTOs in `src/application/dto/`:
  - `GameDTO.ts` for data transfer between layers
  - Any other DTOs needed for use case inputs/outputs
- Create orchestration service in `src/application/services/` for coordinating calls between layers
- Create unit tests in `src/tests/application/` with mocked ports (using vitest mocking)

## Constraints

- Application layer can import domain/ but NOT presentation/ or infrastructure/
- Do NOT implement any infrastructure adapters (will be in later milestones)
- Do NOT add any UI
- Use cases should be thin orchestration layers, NOT business logic (which belongs in domain/)

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.