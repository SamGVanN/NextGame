# NextGame 🎮

> Choisir quoi jouer ensuite, selon tes critères.

Application de bureau **hors ligne**, **légère** et **multiplateforme** pour gérer et classer
un backlog de jeux vidéo. Elle remplace un classeur Excel : deux listes (possédés, non
possédés) classées à la main, un classement final calculé, des filtres, des métadonnées
récupérées depuis RAWG et IGDB.

## Pile technique

Tauri 2 · SvelteKit (Svelte 5) · TypeScript strict · SQLite + Drizzle ORM · Tailwind CSS v4 ·
Vitest · Zod.

## Démarrage rapide

Prérequis : Node.js 22.12+, et pour l'application de bureau Rust stable plus les dépendances
système de Tauri (voir [development.md](docs/DEVELOPMENT/development.md)).

```bash
npm install          # installe et prépare SvelteKit
npm run check        # typecheck + tests
npm run tauri dev    # lance l'application
```

## Avancement

Ce que fait NextGame, livré et prévu : [docs/PRODUCT.md](docs/PRODUCT.md). Avancement des plans : [docs/PLANS/README.md](docs/PLANS/README.md).

## Documentation

Point d'entrée : [docs/README.md](docs/README.md). Pour les agents IA : [AGENTS.md](AGENTS.md).

## Principes

1. Le classement est le cœur du projet : une seule implémentation, testée à 100 %.
2. Le domaine ne dépend d'aucune technologie.
3. On suit le plan phase par phase, sans dériver.
4. Aucune opération ne peut laisser les données à moitié modifiées.
5. « Aussi simple que possible, mais prêt à évoluer. »
