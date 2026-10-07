# NextGame — Documentation

> **Hub central de toute la documentation NextGame**

---

## 📚 Structure de la Documentation

La documentation NextGame est organisée en **3 piliers clairs** :

```
docs/
├── REFERENCE/               # 📚 Documentation de Référence
│   ├── README.md            # Hub de cette section
│   ├── project.md           # Manifest du projet, philosophie, objectifs
│   ├── architecture.md      # Structure des couches, règles de dépendances
│   ├── ranking-rules.md     # ⭐ LE COEUR - Algorithme de ranking
│   ├── domain-model.md      # Entités, value objects, types
│   ├── coding-standards.md   # Conventions TypeScript, style
│   └── git.md               # Workflow Git, conventions
│
├── PRD/                     # 📋 Product Requirements Documents
│   ├── README.md            # Hub des PRD (tableau des phases)
│   ├── phase-00-bootstrap/
│   │   └── PRD.md           # Setup initial (Tauri + SvelteKit)
│   ├── phase-01-domain/
│   │   └── PRD.md           # Couche domaine (entités, services, ports)
│   ├── phase-02-persistence/
│   │   └── PRD.md           # Base de données (SQLite + Drizzle)
│   ├── phase-03-use-cases/
│   │   └── PRD.md           # Logique applicative (orchestration)
│   ├── phase-04-backup/
│   │   └── PRD.md           # Sauvegarde et export des données
│   ├── phase-05-api-providers/
│   │   └── PRD.md           # Intégrations RAWG, IGDB, HLTB
│   ├── phase-06-ui-foundation/
│   │   └── PRD.md           # Fondations UI (Tauri, SvelteKit, stores)
│   ├── phase-07-ui-main-views/
│   │   └── PRD.md           # Vues principales (listes, DnD, filtres)
│   └── phase-08-ui-settings/
│       └── PRD.md           # Paramètres (backup, API keys)
│
└── DEVELOPMENT/             # 🛠️ Guides Pratiques
    ├── README.md            # Hub de cette section
    ├── development.md       # Workflow de développement, phases
    ├── testing.md           # Stratégie de tests, exemples, mocking
    ├── data-safety.md       # Backups, validation, règles de sécurité
    ├── quick-reference.md    # Aide-mémoire, commandes, raccourcis
    ├── api-providers.md     # Interface GameMetadataProvider, adapters
    └── data-backup.md        # Stratégie de backup, format JSON
```

---

## 🎯 Par Où Commencer ?

### Pour les Nouveaux Contributeurs

1. **Lisez d'abord** (15-20 minutes) :
   - [REFERENCE/project.md](./REFERENCE/project.md) — Pourquoi NextGame existe
   - [REFERENCE/architecture.md](./REFERENCE/architecture.md) — Comment le projet est structuré
   - [REFERENCE/ranking-rules.md](./REFERENCE/ranking-rules.md) — **LE COEUR** (algorithme de ranking)

2. **Choisissez une phase** et lisez son PRD :
   - [PRD/README.md](./PRD/README.md) — Tableau de toutes les phases
   - Chaque phase a son **PRD.md** avec tous les détails

3. **Lisez le brief technique** :
   - [implementation-plan/index.md](../implementation-plan/index.md) — Vue d'ensemble
   - Chaque phase a son fichier **phase-XX-*.md**

### Pour les Agents IA

Voir [.ia/README.md](../.ia/README.md) pour les instructions spécifiques aux agents.

---

## 📖 Tableau des Phases

| Phase | Nom | PRD | Brief Technique | Statut |
|-------|------|-----|------------------|--------|
| 00 | Project Bootstrap | [PRD](./PRD/phase-00-bootstrap/PRD.md) | [Brief](../implementation-plan/phase-00-bootstrap.md) | ⬜ À faire |
| 01 | Domain Layer | [PRD](./PRD/phase-01-domain/PRD.md) | [Brief](../implementation-plan/phase-01-domain.md) | ⬜ À faire |
| 02 | Persistence Layer | [PRD](./PRD/phase-02-persistence/PRD.md) | [Brief](../implementation-plan/phase-02-persistence.md) | ⬜ À faire |
| 03 | Application Use Cases | [PRD](./PRD/phase-03-use-cases/PRD.md) | [Brief](../implementation-plan/phase-03-use-cases.md) | ⬜ À faire |
| 04 | Backup & Export | [PRD](./PRD/phase-04-backup/PRD.md) | [Brief](../implementation-plan/phase-04-backup.md) | ⬜ À faire |
| 05 | API Providers | [PRD](./PRD/phase-05-api-providers/PRD.md) | [Brief](../implementation-plan/phase-05-api-providers.md) | ⬜ À faire |
| 06 | UI Foundation | [PRD](./PRD/phase-06-ui-foundation/PRD.md) | [Brief](../implementation-plan/phase-06-ui-foundation.md) | ⬜ À faire |
| 07 | UI Main Views | [PRD](./PRD/phase-07-ui-main-views/PRD.md) | [Brief](../implementation-plan/phase-07-ui-main-views.md) | ⬜ À faire |
| 08 | UI Settings | [PRD](./PRD/phase-08-ui-settings/PRD.md) | [Brief](../implementation-plan/phase-08-ui-settings.md) | ⬜ À faire |

---

## 🚀 Ordre des Phases

> **⚠️ CRITICAL: Toujours suivre cet ordre. Ne jamais sauter de phase.**

```
Phase 00 (Bootstrap)
    ↓
Phase 01 (Domain Layer)
    ↓
Phase 02 (Persistence Layer)
    ↓
Phase 03 (Application Use Cases)
    ↓
┌───────────────────────────────┐
│ Phase 04 (Backup & Export)    │ ← Parallélisable
│ Phase 05 (API Providers)      │ ← Parallélisable
│ Phase 06 (UI Foundation)      │ ← Parallélisable
└───────────────────────────────┘
    ↓
Phase 07 (UI Main Views)
    ↓
Phase 08 (UI Settings)
    ↓
v1.0 COMPLETE ✅
```

### Parallélisation

Après **Phase 03**, les phases **04, 05, 06** peuvent être travaillées **en parallèle** par différentes équipes.

**Phase 08** peut commencer dès que **Phase 04 + Phase 06** sont terminées.

---

## 📌 Règles Absolues (À RETENIR)

1. **`domain/` a ZERO dépendances** — Pas de SQLite, Svelte, Tauri, fetch
2. **Le ranking est le cœur** — `finalScore = manualRank * (owned ? 1 : 2)` doit TOUJOURS être correct
3. **Layers matter** — Respecter : domain → application → presentation ← infrastructure
4. **Tester le ranking** — 100% de couverture obligatoire pour `ranking.service`
5. **Follow the phases** — Ne JAMAIS sauter une phase

---

## 🔗 Liens Externes

- [Tauri Documentation](https://tauri.app/v2/start/)
- [SvelteKit Documentation](https://kit.svelte.dev/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Tailwind CSS v4 Documentation](https://tailwindcss.com/docs)
- [Vitest Documentation](https://vitest.dev/)

---

## 📅 Changelog

| Date | Changement | Auteur |
|------|------------|--------|
| 2026-10-07 | **Réorganisation complète** : 3 piliers (REFERENCE, PRD, DEVELOPMENT) + création des PRD pour toutes les phases | AI Agent |
| [Date initiale] | Création initiale de la documentation | Humain |

---

## 💡 Conseils

- **Pour les développeurs** : Commencez toujours par [REFERENCE/architecture.md](./REFERENCE/architecture.md)
- **Pour les testeurs** : Lisez [DEVELOPMENT/testing.md](./DEVELOPMENT/testing.md)
- **Pour comprendre le produit** : Lisez [PRD/README.md](./PRD/README.md)
- **Pour les agents IA** : Lisez [.ia/README.md](../.ia/README.md)

---

*Dernière mise à jour: 2026-10-07*  
*Version: 2.0*
