# Architecture — NextGame

## Vue d'ensemble

NextGame suit une architecture inspirée de **Hexagonal Architecture (Ports & Adapters)**, dans une version délibérément simplifiée et pragmatique, adaptée à un projet desktop personnel.

Ce n'est pas une Clean Architecture enterprise. C'est une architecture **propre mais pas complexe**.

---

## Principe fondamental

> Le domaine métier est le centre de gravité du projet.

Le domaine ne dépend de rien. Tout le reste dépend du domaine.

```
presentation → application → domain
infrastructure          → domain / application
```

---

## Les 4 couches

### `domain/`

**Le cœur du projet. Ne doit jamais être modifié pour des raisons techniques.**

Contient :
- Entités métier (`Game`, `GameList`, etc.)
- Value objects (`ManualRank`, `Metascore`, `HLTBDuration`)
- Services domaine (calcul de classement, tie-breakers, tri)
- Ports / interfaces (définition des contrats sans implémentation)
- Types métier

Ne doit **jamais** contenir :
- Imports SQLite
- Imports Tauri
- Imports Svelte
- Appels `fetch`
- Logique UI

---

### `application/`

**Orchestre les use cases. Ne contient pas de règles métier.**

Contient :
- Use cases (ex: `CalculateRankingUseCase`, `ReorderGamesUseCase`)
- DTOs (transfert de données entre couches)
- Services applicatifs (orchestration)

Dépend de :
- `domain/` (entités + ports)

N'implémente **pas** les ports — elle les consomme.

---

### `infrastructure/`

**Implémente les ports définis dans le domaine.**

Contient :
- Repositories SQLite (implémentent `GameRepository`)
- Clients API (IGDB, RAWG, HLTB — implémentent `GameMetadataProvider`)
- Intégration Tauri (commandes Rust exposées)
- Accès filesystem (backups, export/import)

La règle : **un adapter peut être remplacé sans toucher au domaine.**

---

### `presentation/`

**Affiche et interagit. Ne contient pas de logique métier.**

Contient :
- Composants Svelte
- Pages SvelteKit
- Stores Svelte (état UI uniquement)
- Drag & drop
- Filtres et tris côté affichage
- Layouts

La UI **appelle les use cases**, elle ne recalcule pas le ranking.

---

## Diagramme des dépendances

```
┌──────────────────────────────────────┐
│           presentation/              │
│   SvelteKit · Svelte · stores · DnD  │
└──────────────────┬───────────────────┘
                   │ appelle
┌──────────────────▼───────────────────┐
│            application/              │
│   use-cases · DTOs · services        │
└──────────────────┬───────────────────┘
                   │ utilise
┌──────────────────▼───────────────────┐
│              domain/                 │
│  entities · rules · ports · types    │
└──────────────────────────────────────┘
                   ▲
                   │ implémente les ports
┌──────────────────┴───────────────────┐
│           infrastructure/            │
│  SQLite · APIs · Tauri · filesystem  │
└──────────────────────────────────────┘
```

---

## Rôle de Rust / Tauri

Rust est utilisé **uniquement** pour :
- La shell Tauri (fenêtre native, cycle de vie)
- L'accès filesystem natif si nécessaire
- Les optimisations de performance futures

Tout le reste — logique métier, persistance, APIs — est en **TypeScript**.

> Objectif v1/v2 : 90% TypeScript / 10% Rust

---

## Règles de codage

| Règle | Pourquoi |
|-------|----------|
| TypeScript strict (`strict: true`) | Attraper les erreurs tôt |
| Pas de `any` | Force une modélisation explicite |
| Fonctions pures dans le domaine | Testabilité maximale |
| Pas de classes inutiles | Fonctions > classes pour la logique |
| Dependency inversion via ports | Permet de swapper les adapters |
| Pas d'imports croisés entre couches | Maintient la séparation des responsabilités |

---

## Ce qu'on évite volontairement

- CQRS
- Event sourcing
- DDD complexe (agrégats, domaine events exhaustifs)
- Clean Architecture enterprise (trop de couches, trop d'indirections)
- Abstractions prématurées

> Philosophie : "As simple as possible, but scalable enough."
