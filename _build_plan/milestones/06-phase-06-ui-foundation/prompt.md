# Milestone 06 — UI Foundation

You are entering plan mode to plan and then build milestone 06 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- Read milestone 00-05 folders to understand what has already been built.

## Your task

1. Plan the implementation for **only** milestone 06 (UI Foundation) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 06's scope.
3. Verify your work against the "Done when" criteria for milestone 06 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/06-phase-06-ui-foundation/milestone-log.md`).

## Key requirements for Milestone 06

- Set up complete SvelteKit routing
- Create Svelte stores in `src/presentation/stores/`:
  - `gameStore.ts` for managing game data
  - `filterStore.ts` for managing filter state
  - `uiStore.ts` for UI state (modals, loading, etc.)
- Create reusable Svelte components in `src/presentation/components/`:
  - `GameCard.svelte` for displaying a single game
  - `GameList.svelte` for displaying a list of games
  - `FilterPanel.svelte` (basic structure, will be completed in M08)
  - `Modal.svelte` for modal dialogs
  - `Button.svelte` for styled buttons
  - `Input.svelte` for styled inputs
- Integrate SortableJS for basic drag & drop setup
- Set up global styling with Tailwind CSS v4
- Implement basic light/dark theme toggle
- Create component tests for reusable components

## Constraints

- Do NOT implement the main views (lists, DnD, filters) - will be in milestone 07
- Do NOT implement functional drag & drop for ranking - will be in milestone 07
- Do NOT implement advanced filtering - will be in milestone 08
- Presentation layer can import application/ and domain/ but NOT infrastructure/
- Do NOT put business logic in components

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.