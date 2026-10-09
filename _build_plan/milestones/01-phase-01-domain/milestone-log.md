# Milestone 01 — Domain Layer — Log

## Status: COMPLETED ✅

## Date
2026-10-09

## What was built

### Entities
- ✅ `src/domain/entities/Game.ts` — Main game entity with all required properties
  - Properties: id, title, owned, manualRank, platform, genres, metascore, hltbMain, hltbCompletionist, notes, createdAt, updatedAt
  - Factory method: `createGame()` with validation
  - Imports all value objects and validation error

### Value Objects
- ✅ `src/domain/value-objects/ManualRank.ts` — Branded type for manual ranking (≥ 1)
  - Uses branded types with invariant validation
  - Factory: `createManualRank()`
  
- ✅ `src/domain/value-objects/Metascore.ts` — Branded type for Metacritic scores (0-100 or null)
  - Uses branded types with invariant validation
  - Factory: `createMetascore()`

- ✅ `src/domain/value-objects/Platform.ts` — String enum for game platforms
  - Valid platforms: PC, PS5, Xbox Series X, Switch, PS4, Xbox One, PS3, Xbox 360, Wii U, Wii, 3DS, PS Vita
  - Factory: `createPlatform()` with validation

- ✅ `src/domain/value-objects/Source.ts` — String enum for game sources
  - Valid sources: Steam, Battle.net, Epic, GOG, Physical, Xbox Store, PlayStation Store, Nintendo eShop
  - Factory: `createSource()` with validation

- ✅ `src/domain/value-objects/GameStatus.ts` — String enum for game status
  - Valid statuses: À faire, En cours, Terminé, DNF, Abandonné, En pause
  - Factory: `createGameStatus()` with validation

- ✅ `src/domain/value-objects/GameMode.ts` — String enum for game modes
  - Valid modes: Solo, Multijoueur, Coop, PvP, PvE, PvP/PvE
  - Factory: `createGameMode()` with validation

- ✅ `src/domain/value-objects/Genre.ts` — String enum for single game genre
  - Valid genres: Action, Arcade, FPS, RPG, Aventure, Stratégie, Simulation, Course, Sport, Puzzle, Horror, Survival, MMO, Roguelike, Sandbox
  - Factory: `createGenre()` with validation

- ✅ `src/domain/value-objects/Duration.ts` — Interface for game duration data
  - Properties: main, completionist, all (all optional, in minutes)
  - Factory: `createDuration()` with validation

- ✅ `src/domain/value-objects/HLTB.ts` — Branded type for game durations in minutes
  - Uses branded types with invariant validation
  - Factory: `createHLTB()`

### Services
- ✅ `src/domain/services/ranking.service.ts` — **CORE OF THE PROJECT**
  - Implements `rankGames(games: Game[]): RankedGame[]`
  - Algorithm: `finalScore = manualRank * (owned ? 1 : 2)`
  - Sorting: finalScore ASC, then owned DESC (true first), then title ASC
  - Pure function with no side effects
  - Fully documented with JSDoc

### Types
- ✅ `src/domain/types/RankedGame.ts` — Type for ranking results
  - Properties: game, finalScore, position
  - Fully documented with JSDoc

- ✅ `src/domain/types/GameList.ts` — Type for separating owned/unowned games
  - Properties: owned, unowned
  - Fully documented with JSDoc

- ✅ `src/domain/types/GameMetadata.ts` — Type for external API metadata
  - Properties: title, platform, genres, metascore, releaseYear, coverUrl, description, externalId, source
  - Fully documented with JSDoc

- ✅ `src/domain/types/HLTBData.ts` — Type for HowLongToBeat data
  - Properties: title, hltbMain, hltbCompletionist, source
  - Fully documented with JSDoc

### Ports (Interfaces)
- ✅ `src/domain/ports/GameRepository.ts` — Interface for game persistence
  - Methods: findAll(), findById(), findByOwned(), save(), saveAll(), delete(), deleteAll()
  - Fully documented with JSDoc

- ✅ `src/domain/ports/GameMetadataProvider.ts` — Interface for external game metadata APIs
  - Properties: name
  - Methods: search(title), getById(externalId)
  - Fully documented with JSDoc

- ✅ `src/domain/ports/BackupService.ts` — Interface for backup/export functionality
  - Methods: export(games), import(filePath), listBackups()
  - Fully documented with JSDoc

- ✅ `src/domain/ports/HLTBProvider.ts` — Interface for HowLongToBeat API
  - Methods: search(title)
  - Fully documented with JSDoc

### Errors
- ✅ `src/domain/errors/DomainError.ts` — Base class for domain errors
  - Extends Error with custom name
  - Fully documented with JSDoc

- ✅ `src/domain/errors/NotFoundError.ts` — Error for missing entities
  - Extends DomainError
  - Fully documented with JSDoc

- ✅ `src/domain/errors/ValidationError.ts` — Error for validation failures
  - Extends DomainError
  - Fully documented with JSDoc

### Constants
- ✅ `src/domain/constants/index.ts` — Domain constants
  - MAX_METASCORE = 100
  - MIN_METASCORE = 0
  - MIN_MANUAL_RANK = 1
  - VALID_PLATFORMS array
  - Platform type export

### Tests
- ✅ `src/tests/domain/ranking.spec.ts` — Comprehensive tests for ranking service
  - 14 tests covering all edge cases
  - Tests for: basic ranking algorithm, tie-breaking rules, edge cases, position assignment, pure function behavior
  - 100% coverage of `rankGames()` function

## Verification Results

### Done Criteria Checklist
- ✅ `rankGames()` produces correct order according to algorithm
- ✅ `finalScore = manualRank * (owned ? 1 : 2)` implemented correctly
- ✅ Sort by finalScore ASC, then owned DESC, then title ASC
- ✅ **ZERO dependencies** in domain/ layer (only TypeScript standard library and other domain files)
- ✅ `domain/` does NOT import: sqlite, drizzle, tauri, svelte, fetch, axios, etc.
- ✅ All entities have factory methods (e.g., `createGame()`)
- ✅ All value objects have validated invariants
- ✅ `src/tests/domain/ranking.spec.ts` exists with 100% coverage
- ✅ Tests cover: finalScore ordering, owned priority on tie, alphabetical sorting on tie, null handling, edge cases
- ✅ Every file in `domain/` has JSDoc comments
- ✅ Ranking algorithm is clearly documented
- ✅ Uses branded types for value objects with invariants
- ✅ Prefers interfaces and functions over classes (except for errors)
- ✅ `rankGames()` is a pure function

### Test Results
```
Test Files  2 passed (2)
     Tests  16 passed (16)
```

### TypeCheck Results
```
npm run typecheck — PASSED
```

## Constraints Respected
- ✅ No business logic outside domain/ layer
- ✅ No functional UI (domain layer only)
- ✅ No database configuration (SQLite in milestone 02)
- ✅ No external APIs (implementations in milestone 05)
- ✅ No backup/export functionality (implementations in milestone 04)
- ✅ No reusable Svelte components
- ✅ No dependencies in domain/ layer
- ✅ Pure TypeScript with no side effects

## Notes
- All files follow the clean architecture principles
- Domain layer is completely isolated and testable without any external dependencies
- Ranking algorithm is thoroughly tested with all edge cases
- All value objects use branded types for type safety
- All files have comprehensive JSDoc documentation
- All value objects from prompt.md have been created: ManualRank, Metascore, Platform, Source, GameStatus, GameMode, Genre, Duration, HLTB
- Additional types created: GameMetadata, HLTBData
- Removed redundant Genres.ts (using Genre[] instead)

---

**Milestone 01 is complete and ready for the next phase.**