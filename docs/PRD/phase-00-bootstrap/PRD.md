# PRD — Phase 00 : Bootstrap

## Objectif

Un projet Tauri 2 + SvelteKit prêt à coder : structure des couches, TypeScript strict, outils de
test et de build, fenêtre qui s'ouvre.

## Dépendances

Aucune.

## Périmètre

- Projet Tauri 2 + SvelteKit (SPA, `adapter-static`, `fallback: 'index.html'`).
- Dossiers `src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/`.
- `tsconfig.json` avec `strict: true`.
- Vitest configuré (`vitest.config.ts`), tests dans `src/tests/`.
- Tailwind CSS v4 via `@tailwindcss/vite`, importé dans `src/app.css`.
- Scripts npm : `dev`, `build`, `tauri`, `test`, `test:watch`, `test:ui`, `typecheck`, `check`,
  et `prepare` (`svelte-kit sync`).
- `src-tauri/tauri.conf.json` : `identifier` `com.nextgame.app`, fenêtre 1200×800
  redimensionnable, `frontendDist` `../build`.
- `src-tauri/capabilities/default.json` : permissions `core:default` pour la fenêtre principale.
- Page d'accueil affichant « Work in Progress ».
- `.gitignore` : `node_modules/`, `build/`, `.svelte-kit/`, `target/`, `coverage/`, `.env*`,
  `*.log`, `data/backups/*.json`.
- `README.md` à la racine avec les commandes de base.

## Hors périmètre

Logique métier, base de données, appels d'API, sauvegardes, composants réutilisables.

## Critères d'acceptation

- [x] `npm install` réussit sur un clone neuf.
- [x] `npm run typecheck` et `npm run test` passent juste après `npm install`.
- [x] `npm run build` produit `build/`.
- [x] `npm run tauri dev` ouvre une fenêtre qui affiche « Work in Progress ».
- [x] `tsc --showConfig` affiche `"strict": true`.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Ajout du script `prepare`, de `capabilities/default.json` ; retrait de `tailwind.config.js` | Corrections issues de l'audit (voir LOG) |
