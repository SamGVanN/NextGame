# NextGame - Project Overview

## Project Purpose

**NextGame** is a lightweight, offline-first desktop application designed to help users manage and prioritize their video game backlog. It replaces an Excel XLSM workflow with a more maintainable, feature-rich solution.

### Project Goals
- local-first
- portable
- cross-platform
- lightweight
- no auth
- no cloud

### Core Value Proposition
Personal game backlog management with automatic ranking based on custom business rules.

### Key Features
- Dual lists (owned/unowned games) with manual drag & drop ranking
- Automatic final ranking calculation using weighted scores
- Metadata enrichment via external APIs (IGDB, RAWG, HLTB)
- SQLite persistence with Drizzle ORM
- JSON export/import and automatic backups
- 100% offline, no accounts, no telemetry

### Technology Stack
- Tauri
- SvelteKit (SPA mode)
- TypeScript
- SQLite
- Drizzle ORM
- Zod
- Vitest
- Tailwind CSS v4

---

## Project Philosophy

> **"As simple as possible, but scalable enough."**

This is a personal project. Prioritize:
1. **Maintainability** — Can you understand it in 6 months?
2. **Clarity** — Is the code easy to follow?
3. **Incremental evolution** — Can you add features without rewriting?
4. **Testable ranking logic** — The heart must be bulletproof

**Not a place for:**
- Pattern showcasing
- Over-engineering
- Enterprise architecture
- Premature optimization

---

## Core Business Rules

### The Golden Rule
**The ranking algorithm is the heart of the project.**
It must ALWAYS be correct and thoroughly tested.

### Business Domain
- Users own games or want to own them
- Games have a manual rank (position in user's list)
- Final priority is calculated automatically
- Metadata can be enriched from external sources
- Data is persisted locally with automatic backups

### Key Entities
- **Game**: The main entity with title, owned status, manual rank, platform, genres, scores, etc.
- **ManualRank**: Value object, integer >= 1
- **Metascore**: Value object, integer 0-100 or null
- **HLTBDuration**: Value object, integer >= 0 (minutes) or null

---

## Why This Project Exists

To solve a personal pain point: managing a growing video game backlog in a way that:
- Is more maintainable than Excel
- Provides automatic, consistent ranking
- Works completely offline
- Is easy to extend with new features
- Follows clean architecture principles

---

*See [architecture.md](./architecture.md) for the technical structure*
*See [ranking-rules.md](./ranking-rules.md) for the algorithm details*
