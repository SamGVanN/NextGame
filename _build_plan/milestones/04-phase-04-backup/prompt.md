# Milestone 04 — Backup & Export

You are entering plan mode to plan and then build milestone 04 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- Read milestone 00-02 folders to understand what has already been built.
- Read milestone 03 folder (`@_build_plan/milestones/03-phase-03-use-cases/milestone-log.md`) for use cases layer.

## Your task

1. Plan the implementation for **only** milestone 04 (Backup & Export) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 04's scope.
3. Verify your work against the "Done when" criteria for milestone 04 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/04-phase-04-backup/milestone-log.md`).

## Key requirements for Milestone 04

- Create `BackupService` in `src/infrastructure/filesystem/BackupService.ts`:
  - `exportAll()` method: exports all games to JSON file
  - `importAll(json: string)` method: validates and imports JSON data
  - `createSnapshot()` method: creates automatic backup before sensitive operations
- Create `AutoBackupService` in `src/infrastructure/filesystem/AutoBackupService.ts`:
  - Automatically creates snapshots before migrations and bulk operations
  - Rotates backups: keeps last 30 in `data/backups/`
- Create Zod schemas in `src/infrastructure/filesystem/schemas.ts` for JSON validation:
  - `gameSchema` for individual game validation
  - `backupSchema` for full backup validation
- Use Tauri FS API for file operations
- Add basic UI buttons in settings or main menu for export/import
- Create integration tests for backup/import functionality

## Constraints

- Do NOT add cloud backup or synchronization
- Do NOT add import from other formats (CSV, Excel)
- Do NOT add schema versioning
- Backup files should be human-readable JSON
- All imported JSON must be validated with Zod before database operations

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.