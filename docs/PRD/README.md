# NextGame — Product Requirements Documents (PRD)

> **Central hub pour toutes les spécifications produit de NextGame**

Ce dossier contient les **Product Requirements Documents (PRD)** pour chaque phase du projet. Un PRD décrit le **QUOI** (objectifs, fonctionnalités, scope) sans prescrire le **COMMENT** (implémentation technique).

---

## 📚 Structure

```
docs/PRD/
├── README.md                  # Ce fichier
├── phase-00-bootstrap/
│   └── PRD.md                # Setup initial (Tauri + SvelteKit)
├── phase-01-domain/
│   └── PRD.md                # Couche domaine (entités, services, ports)
├── phase-02-persistence/
│   └── PRD.md                # Base de données (SQLite + Drizzle)
├── phase-03-use-cases/
│   └── PRD.md                # Logique applicative (orchestration)
├── phase-04-backup/
│   └── PRD.md                # Sauvegarde et export des données
├── phase-05-api-providers/
│   └── PRD.md                # Intégrations RAWG, IGDB, HLTB
├── phase-06-ui-foundation/
│   └── PRD.md                # Fondations UI (Tauri, SvelteKit, stores)
├── phase-07-ui-main-views/
│   └── PRD.md                # Vues principales (listes, DnD, filtres)
└── phase-08-ui-settings/
    └── PRD.md                # Paramètres (backup, API keys)
```

---

## 🎯 Ordre des Phases

> **⚠️ CRITICAL: Toujours suivre cet ordre. Ne jamais sauter de phase.**

```
Phase 00 → Phase 01 → Phase 02 → Phase 03
        ↓        ↓        ↓        ↓
   (Bootstrap)  (Domain)  (Persistence) (Use Cases)
        ↓        ↓        ↓
        └───────────────────────────────┬───────────────────────────┘
                                    ▼
                            Phase 04 → Phase 05 → Phase 06
                             (Backup)   (APIs)    (UI Foundation)
                                    ↓        ↓        ↓
                                    └───────────────────────────┬───────────────┘
                                                        ▼
                                                    Phase 07 → Phase 08
                                               (Main Views)  (Settings)
                                                        ↓
                                                    v1.0 COMPLETE
```

### Parallélisation Possible

Après **Phase 03**, les phases **04, 05, 06** peuvent être travaillées **en parallèle** par différentes équipes :

- **Équipe A** : Phase 04 (Backup & Export)
- **Équipe B** : Phase 05 (API Providers)
- **Équipe C** : Phase 06 (UI Foundation)

**Phase 08** peut commencer dès que **Phase 04 + Phase 06** sont terminées (même si Phase 05 et 07 ne le sont pas).

---

## 📖 Comment Lire un PRD

Chaque PRD suit cette structure :

1. **📌 Résumé** — Objectif en 1-2 phrases
2. **🎯 Contexte** — Pourquoi cette phase existe, dépendances
3. **✅ In Scope** — Fonctionnalités et livrables **inclus**
4. **❌ Out of Scope** — Fonctionnalités **exclues** (seront dans une autre phase)
5. **👥 Personas / Users** — Qui utilise cette feature
6. **🔄 User Flows** — Séquences d'actions utilisateur
7. **🏗️ Data Model** — Entités, types, schéma
8. **🔌 Intégrations Externes** — APIs, services, dépendances
9. **📋 Critères d'Acceptation** — Ce qui doit être vrai pour valider la phase
10. **⚠️ Contraintes Techniques** — Règles à respecter
11. **📅 Planning & Dépendances** — Ordre, parallélisation, estimation

---

## 📋 Liste des PRD par Phase

| Phase | Nom | Statut | Dépend de | Parallélisable avec | Bloque |
|-------|------|--------|-----------|--------------------------|--------|
| [00](phase-00-bootstrap/PRD.md) | Project Bootstrap | ⬜ À faire | Aucune | ❌ Aucune | 01 |
| [01](phase-01-domain/PRD.md) | Domain Layer | ⬜ À faire | 00 | ❌ Aucune | 02, 03 |
| [02](phase-02-persistence/PRD.md) | Persistence Layer | ⬜ À faire | 01 | ❌ Aucune | 03 |
| [03](phase-03-use-cases/PRD.md) | Application Use Cases | ⬜ À faire | 02 | ❌ Aucune | 04, 05, 06 |
| [04](phase-04-backup/PRD.md) | Backup & Export | ⬜ À faire | 03 | ✅ **05, 06** | 08 |
| [05](phase-05-api-providers/PRD.md) | API Providers | ⬜ À faire | 03 | ✅ **04, 06** | - |
| [06](phase-06-ui-foundation/PRD.md) | UI Foundation | ⬜ À faire | 03 | ✅ **04, 05** | 07, 08 |
| [07](phase-07-ui-main-views/PRD.md) | UI Main Views | ⬜ À faire | 06 | ❌ Aucune | 08 |
| [08](phase-08-ui-settings/PRD.md) | UI Settings & Backup | ⬜ À faire | 04+06+07 | ❌ Aucune | - |

---

## 🎯 Priorités

### 🔴 CRITICAL (Ne pas skip)
- **Phase 00** : Sans setup, rien ne fonctionne
- **Phase 01** : Sans domaine, pas de logique métier
- **Phase 03** : Sans use cases, pas d'orchestration
- **Phase 04** : **Sécurité des données** — Snapshots automatiques obligatoires

### 🟡 HIGH
- **Phase 02** : Sans persistance, pas de données entre sessions
- **Phase 05** : Sans API providers, pas d'enrichissement automatique
- **Phase 06** : Sans UI foundation, pas d'interface

### 🟢 MEDIUM
- **Phase 07** : UI fonctionnelle mais sans settings
- **Phase 08** : Dernière phase pour compléter la v1.0

---

## 📝 Changelog des PRD

| Date | Phase | Changement | Auteur |
|------|-------|------------|--------|
| 2026-10-07 | Toutes | Création initiale des PRD | AI Agent |

---

## 🔗 Liens Utiles

- [Tableau des phases dans implementation-plan/](../implementation-plan/index.md)
- [Architecture du projet](../REFERENCE/architecture.md)
- [Algorithme de ranking (LE COEUR)](../REFERENCE/ranking-rules.md)
- [Workflow de développement](../DEVELOPMENT/development.md)

---

*Last updated: 2026-10-07*  
*Document version: 1.0*
