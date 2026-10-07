# Milestone 08 — UI Settings

You are entering plan mode to plan and then build milestone 08 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- Read milestone 00-07 folders to understand what has already been built.

## Your task

1. Plan the implementation for **only** milestone 08 (UI Settings) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 08's scope.
3. Verify your work against the "Done when" criteria for milestone 08 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/08-phase-08-ui-settings/milestone-log.md`).

## Key requirements for Milestone 08

- Create settings page in `src/routes/settings/+page.svelte`
- Create settings layout in `src/routes/settings/+layout.svelte`
- Implement settings tabs/navigation:
  - **API Keys tab**:
    - Input fields for RAWG API Key and IGDB API Key
    - Input type="password" to hide keys
    - Validation that keys are non-empty strings
    - Save button that persists to Tauri Store or localStorage
    - Help text with links to get API keys
    - Success/error feedback messages
  - **Backup tab**:
    - Export button: triggers `BackupService.exportAll()` and downloads JSON file
    - Import button: file picker + validation + calls `BackupService.importAll()`
    - List of automatic backups (from `data/backups/`)
    - Option to delete old backups
  - **App tab** (basic preferences):
    - Theme toggle (light/dark)
    - Language selector (placeholder for future i18n)
- Persist settings between sessions using Tauri Store
- Create interaction tests for settings functionality

## Constraints

- Do NOT add cloud synchronization
- Do NOT add multi-user management
- Do NOT add notifications
- Settings should be simple and focused on the v1 scope
- API keys must NEVER be sent to any server or logged
- All backup operations must validate JSON with Zod before database writes

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.