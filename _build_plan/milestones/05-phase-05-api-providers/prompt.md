# Milestone 05 — API Providers

You are entering plan mode to plan and then build milestone 05 of this project.

## Context

- Read `@_build_plan/prd.md` for the full project context, scope, data model, and tech stack.
- Read milestone 00-04 folders to understand what has already been built.

## Your task

1. Plan the implementation for **only** milestone 05 (API Providers) as defined in the PRD. Do not plan or build anything from later milestones.
2. After the user confirms the plan, build only what is in milestone 05's scope.
3. Verify your work against the "Done when" criteria for milestone 05 in the PRD.
4. When complete, write a `milestone-log.md` in this folder (`_build_plan/milestones/05-phase-05-api-providers/milestone-log.md`).

## Key requirements for Milestone 05

- Implement `RAWGProvider` in `src/infrastructure/api/rawg/RAWGProvider.ts`:
  - Implements `GameMetadataProvider` port
  - `search(title: string, apiKey: string)` method for searching games
  - `getById(externalId: string, apiKey: string)` method for getting game by ID
  - Uses RAWG API with user-provided API key
  - Validates responses with Zod
- Implement `IGDBProvider` in `src/infrastructure/api/igdb/IGDBProvider.ts`:
  - Same interface as RAWGProvider
  - Uses IGDB/Twitch API
  - Requires user API key
- Implement `HLTBProvider` in `src/infrastructure/api/hltb/HLTBProvider.ts`:
  - Implements `GameMetadataProvider`
  - Uses public HLTB API (no key required)
- Create API cache service in `src/infrastructure/api/cache/ApiCacheService.ts`:
  - Caches API results in SQLite `apiCache` table
  - Cache duration: 24 hours (configurable)
  - Cache key format: `{provider}:{type}:{query}` (e.g., `rawg:search:the-witcher-3`)
- Create `MetadataEnrichmentService` in `src/application/services/MetadataEnrichmentService.ts`:
  - Uses the providers to enrich Game metadata
  - Implements caching through ApiCacheService
- Create UI in settings for user to enter RAWG and IGDB API keys
- Store API keys locally in Tauri Store or localStorage (NOT in code or git)
- Create unit tests with mocked API responses

## Constraints

- Do NOT add automatic import from Steam or other platforms
- Do NOT add automatic periodic metadata updates
- Do NOT add automatic fallback between providers (can be added later in backlog)
- All API responses must be validated with Zod before use
- API keys must be provided by the user, not hardcoded

Ask me any clarifying questions using AskUserQuestion tool to lock in the implementation plan for this milestone.