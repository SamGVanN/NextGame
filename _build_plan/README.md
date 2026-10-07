# _build_plan/ — NextGame Build Plan

> **⚠️ TEMPORARY FILES — Do not treat as long-living documentation**

This folder contains the **initial build plan artifacts** for NextGame, generated to guide the development process. These files are **temporary** and exist only for the initial build-out phase.

**Do not reference, import, or depend on anything in this folder from your code.**

Once all milestones are complete and NextGame v1.0 is shipped, this entire `_build_plan/` folder **should be deleted** from the codebase.

---

## 📚 Structure

```
_build_plan/
├── README.md                     # This file
├── prd.md                       # Global PRD (summary of all phases)
└── milestones/
    ├── 1-phase-00-bootstrap/
    │   └── prompt.md            # Execution prompt for Phase 00
    ├── 2-phase-01-domain/
    │   └── prompt.md            # Execution prompt for Phase 01
    ├── 3-phase-02-persistence/
    │   └── prompt.md            # Execution prompt for Phase 02
    ├── 4-phase-03-use-cases/
    │   └── prompt.md            # Execution prompt for Phase 03
    ├── 5-phase-04-backup/
    │   └── prompt.md            # Execution prompt for Phase 04
    ├── 6-phase-05-api-providers/
    │   └── prompt.md            # Execution prompt for Phase 05
    ├── 7-phase-06-ui-foundation/
    │   └── prompt.md            # Execution prompt for Phase 06
    ├── 8-phase-07-ui-main-views/
    │   └── prompt.md            # Execution prompt for Phase 07
    └── 9-phase-08-ui-settings/
        └── prompt.md            # Execution prompt for Phase 08
```

---

## 🚀 How to Use These Files

### For Coding Agents

1. **Start with Phase 00**: Open `_build_plan/milestones/1-phase-00-bootstrap/prompt.md`
2. **Follow the instructions** in the prompt to plan and build Phase 00
3. **Write milestone-log.md** when complete (in the same folder)
4. **Move to Phase 01**: Open `_build_plan/milestones/2-phase-01-domain/prompt.md`
5. **Repeat** for each phase in order

### For Humans (Project Owner)

- Review `prd.md` to understand the full project scope
- Review each phase's PRD in `docs/PRD/phase-XX-*/PRD.md` for detailed specifications
- Use the prompts to brief coding agents
- Review `milestone-log.md` files to track progress

---

## 📋 Phase Order (CRITICAL)

> **Always follow this exact order. Never skip a phase.**

```
1. Phase 00: Project Bootstrap         → Must be first
2. Phase 01: Domain Layer              → After 00
3. Phase 02: Persistence Layer          → After 01
4. Phase 03: Application Use Cases      → After 02
   ↓
   ┌─────────────────────────────────┐
   ▼                             ▼                 ▼
5. Phase 04: Backup & Export    6. Phase 05: API Providers   7. Phase 06: UI Foundation
   ↓                             ↓                 ↓
   └─────────────────────────────────┬───────────────────────────┘
                                   ▼
                              8. Phase 07: UI Main Views
                                   ↓
                              9. Phase 08: UI Settings
                                   ↓
                            v1.0 COMPLETE ✅
```

### Parallelization Opportunities

After **Phase 03** is complete:
- **Phase 04**, **Phase 05**, and **Phase 06** can be worked on **in parallel**

**Phase 08** can start once **Phase 04 + Phase 06** are complete.

---

## 📖 Detailed Documentation

For complete specifications, see:

- **Global PRD**: `_build_plan/prd.md` (this folder)
- **Per-Phase PRD**: `docs/PRD/phase-XX-*/PRD.md` (detailed product requirements)
- **Technical Briefs**: `implementation-plan/phase-XX-*.md` (implementation details)
- **Reference Docs**: `docs/REFERENCE/` (architecture, ranking rules, domain model)
- **Development Guides**: `docs/DEVELOPMENT/` (testing, data safety, etc.)

---

## ⚠️ Important Notes

1. **Temporary**: These files exist only for the initial build. Delete `_build_plan/` after v1.0.
2. **No Code Dependencies**: No code should import, reference, or depend on these files.
3. **Milestone Logs**: After each milestone, the coding agent writes a `milestone-log.md` with:
   - What's new in the app (user-facing features)
   - Implementation details
   - Decisions made
   - Deviations from PRD

---

## 📅 Milestone Status

| # | Phase | Status | Prompt | Log |
|---|-------|--------|--------|-----|
| 1 | Bootstrap | ⬜ Not Started | ✅ | ❌ |
| 2 | Domain Layer | ⬜ Not Started | ✅ | ❌ |
| 3 | Persistence | ⬜ Not Started | ✅ | ❌ |
| 4 | Use Cases | ⬜ Not Started | ✅ | ❌ |
| 5 | Backup & Export | ⬜ Not Started | ✅ | ❌ |
| 6 | API Providers | ⬜ Not Started | ✅ | ❌ |
| 7 | UI Foundation | ⬜ Not Started | ✅ | ❌ |
| 8 | UI Main Views | ⬜ Not Started | ✅ | ❌ |
| 9 | UI Settings | ⬜ Not Started | ✅ | ❌ |

---

*Last updated: 2026-10-07*  
*Build Plan Version: 1.0*
