# Milestone 00 — Project Bootstrap

You are entering plan mode to plan and then build milestone 00 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- This is the **first milestone** — there is no prior milestone to read.

## Your task

1. Plan the implementation for **only** milestone 00 (Project Bootstrap) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 00's scope.
3. Verify your work against the "Done when" criteria for milestone 00 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/00-phase-00-bootstrap/milestone-log.md`).

## Key requirements for Milestone 00

- Initialize Tauri + SvelteKit project with `npm create tauri-app@latest`
- Set up folder structure: `src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/`
- Configure TypeScript with `strict: true` and all strict options enabled
- Install all dependencies: `@tauri-apps/api`, `drizzle-orm`, `better-sqlite3`, `zod`, `sortablejs`, `vitest`, `tailwindcss`, `@tailwindcss/vite`
- Configure npm scripts: `tauri dev`, `tauri build`, `test`, `typecheck`, `test:watch`, `test:ui`
- Set up Tauri configuration: `tauri.conf.json` with identifier `com.nextgame.app`, window 1200x800, filesystem permissions
- Set up SvelteKit: `vite.config.ts`, `svelte.config.js`, `src/routes/+layout.svelte`, `src/routes/+page.svelte` with "Work in Progress"
- Create `.gitignore` with `node_modules/`, `dist/`, `.svelte-kit/`, `target/`, `*.log`, `.env`, `data/backups/*.json`

## Constraints

- Do NOT add any business logic (domain/ stays empty)
- Do NOT add any functional UI beyond the placeholder
- Do NOT configure the database (SQLite will be in milestone 02)
- Do NOT add any external APIs
- Do NOT add backup/export functionality
- Do NOT add any reusable Svelte components

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.