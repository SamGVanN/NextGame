# Implementation Plan — NextGame

## Vue d'ensemble

Ce dossier contient le plan de développement séquentiel de NextGame, découpé en phases indépendantes assignables à des agents de développement.

**Workflow :**
1. Le garde-fou (humain) assigne une phase à un agent
2. L'agent exécute la phase selon le brief
3. L'agent ouvre une MR
4. Le garde-fou valide, merge, puis assigne la phase suivante

---

## Règles pour les agents

- Lire **ANTIGRAVITY.md** avant de commencer
- Lire les **docs/** référencés dans chaque phase
- Respecter strictement l'ordre des phases (pas de sauts)
- Ne pas toucher aux couches non concernées par la phase
- Chaque phase doit se terminer avec les tests qui passent
- Créer une branche `phase/XX-nom` pour chaque phase

---

## Séquence des phases

| Phase | Nom | Dépend de | Statut |
|-------|-----|-----------|--------|
| [00](phase-00-bootstrap.md) | Project Bootstrap | — | ⬜ À faire |
| [01](phase-01-domain.md) | Domain Layer | Phase 00 | ⬜ À faire |
| [02](phase-02-persistence.md) | Persistence Layer | Phase 01 | ⬜ À faire |
| [03](phase-03-use-cases.md) | Application Use Cases | Phase 02 | ⬜ À faire |
| [04](phase-04-backup.md) | Backup & Export | Phase 03 | ⬜ À faire |
| [05](phase-05-api-providers.md) | API Providers | Phase 03 | ⬜ À faire |
| [06](phase-06-ui-foundation.md) | UI Foundation | Phase 03 | ⬜ À faire |
| [07](phase-07-ui-main-views.md) | UI Main Views | Phase 06 | ⬜ À faire |
| [08](phase-08-ui-settings.md) | UI Settings & Backup | Phase 06 + 04 | ⬜ À faire |

---

## Architecture de référence

```
presentation → application → domain
infrastructure          → domain / application
```

```
src/
├── domain/           # Phase 01
├── application/      # Phase 03
├── infrastructure/
│   ├── database/     # Phase 02
│   ├── api/          # Phase 05
│   ├── tauri/        # Phase 06
│   └── filesystem/   # Phase 04
├── presentation/     # Phases 06, 07, 08
└── shared/           # Phases 01+
data/backups/         # Phase 04
```
