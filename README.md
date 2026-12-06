# NextGame 🎮

> Compagnon personnel de joueur — Choisir quoi jouer ensuite, selon tes critères.

Application desktop **offline-first**, **légère** et **cross-platform** pour gérer et prioriser ta liste de jeux vidéo. Remplace un workflow Excel XLSM avec macros.

---

## Stack

| Couche       | Technologie              |
|--------------|--------------------------|
| Desktop      | Tauri                    |
| Frontend     | SvelteKit + TypeScript   |
| Styling      | Tailwind CSS             |
| Base de données | SQLite + Drizzle ORM  |
| Tests        | Vitest                   |
| Validation   | Zod                      |

> **Philosophie :** 90% TypeScript / 10% Rust. Rust uniquement pour la shell Tauri, le filesystem et les optimisations futures.

---

## Fonctionnalités cibles

- **Listes de jeux** avec drag & drop (possédés / non possédés)
- **Classement final** calculé automatiquement selon les règles métier
- **Tri** par metascore, durée, classement final, etc.
- **Filtres** par genre, plateforme, statut de possession
- **Métadonnées automatiques** via APIs externes (IGDB, RAWG, HLTB)
- **Export / Import JSON** + snapshots locaux
- **100% offline**, aucun compte, aucune télémétrie

---

## Phases de développement

```
Phase 1 — Domaine métier (TypeScript pur, sans UI)
  → Game entity, ranking rules, filters, sorting, use cases

Phase 2 — Persistance
  → SQLite + Drizzle ORM + migrations + repository pattern

Phase 3 — APIs externes
  → GameMetadataProvider interface + RAWG / IGDB / HLTB adapters

Phase 4 — UI Svelte
  → SvelteKit + drag & drop + filtres + vues
```

---

## Structure du projet

```
src/
├── domain/           # Entités, règles métier, ports — CŒUR DU PROJET
│   ├── entities/
│   ├── value-objects/
│   ├── services/
│   ├── ports/
│   └── types/
├── application/      # Use cases, orchestration
│   ├── use-cases/
│   ├── dto/
│   └── services/
├── infrastructure/   # Adapters: SQLite, APIs, Tauri, filesystem
│   ├── database/
│   ├── api/
│   ├── tauri/
│   └── filesystem/
├── presentation/     # UI Svelte uniquement
│   ├── components/
│   ├── stores/
│   ├── pages/
│   ├── dnd/
│   └── styles/
├── shared/           # Utils, constantes, types partagés
└── tests/
data/
└── backups/          # Snapshots JSON automatiques
docs/                 # Documentation du projet
```

---

## Documentation

| Document | Description |
|----------|-------------|
| [Architecture](docs/architecture.md) | Principes Clean Architecture appliqués au projet |
| [Domaine métier](docs/domain-model.md) | Entités, value objects, règles de gestion |
| [Règles de classement](docs/ranking-rules.md) | Algorithme de ranking, cas limites, tests |
| [API Providers](docs/api-providers.md) | Interface GameMetadataProvider + adapters |
| [Guide de développement](docs/development-guide.md) | Conventions, workflow, stack décisions |
| [Backup & Export](docs/data-backup.md) | Stratégie snapshot, import/export JSON |

---

## Démarrage rapide

> ⚠️ Prérequis : Node.js 22.12+, Rust stable, `cargo` installé

```bash
# Installer les dépendances
npm install

# Lancer en mode développement
npm run tauri dev

# Lancer les tests
npm run test
```

---

## Principes fondamentaux

1. **Le domaine métier est central** — La logique de classement ne doit jamais dépendre de SQLite, Tauri, ou Svelte
2. **Architecture par phases** — Ne pas commencer par la UI
3. **Interface MetadataProvider** — Les APIs gaming meurent et changent ; l'abstraction est obligatoire
4. **Snapshots dès le début** — Corruption SQLite et migrations cassées arrivent
5. **Simplicité avant tout** — "As simple as possible, but scalable enough"
