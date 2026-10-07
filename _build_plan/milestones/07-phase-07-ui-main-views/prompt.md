# Milestone 07 — UI Main Views

You are entering plan mode to plan and then build milestone 07 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- Read milestone 00-06 folders to understand what has already been built.

## Your task

1. Plan the implementation for **only** milestone 07 (UI Main Views) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 07's scope.
3. Verify your work against the "Done when" criteria for milestone 07 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/07-phase-07-ui-main-views/milestone-log.md`).

## Key requirements for Milestone 07

- Create main page in `src/routes/+page.svelte`:
  - Display both game lists (owned and not-owned) side by side or in tabs
  - Integrated with stores from milestone 06
- Implement functional drag & drop with SortableJS:
  - Each list (owned/not-owned) is a separate sortable container
  - Drag & drop updates `manualRank` automatically (1 = top, 2 = second, etc.)
  - Auto-saves to database after reordering
- Implement automatic final ranking calculation:
  - Recalculates `finalScore = manualRank * (owned ? 1 : 2)` after any change
  - Sorts all games by finalScore ascending
  - Displays combined ranked list
- Complete FilterPanel from milestone 06:
  - **Enum filters (multi-select)**: genre, platform, source, status, gameMode
  - **Numeric filters with operators**: metascore (>=, <=, =, between), releaseDate, duration
  - Logic: AND between different filter types, OR within same filter type
  - Real-time filtering (reactive)
- Implement sorting:
  - By finalScore (default), title (A-Z/Z-A), releaseDate, metascore, duration
- Display metadata in GameCard:
  - Cover image, title, platform, source, status, metascore, duration
- Implement auto-update of UI after any modification
- Create interaction tests for drag & drop and filtering

## Constraints

- Do NOT implement user settings UI (will be in milestone 08)
- Do NOT implement export/import UI (will be in milestone 08)
- Do NOT add cloud synchronization
- All business logic must be in domain/ or application/, NOT in presentation/
- Drag & drop must use the ranking algorithm from domain/services/ranking.service.ts

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.