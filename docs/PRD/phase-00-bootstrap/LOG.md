# Phase 00 — Journal

## Résumé

Livrée le 2026-10-07 (commit `9afb6eb`). Projet Tauri 2 + SvelteKit initialisé, structure des
couches, Vitest, Tailwind v4. Un audit du 2026-12-12 a montré que plusieurs points annoncés
comme faits ne l'étaient pas ; ils ont été corrigés (fusion `032b068`).

## Critères d'acceptation

- [x] `npm install` réussit sur un clone neuf — vérifié le 2026-12-12 avec `npm ci`.
- [x] `npm run typecheck` et `npm run test` passent juste après `npm install` — vérifié le
  2026-12-12 après suppression de `.svelte-kit/` puis `npm ci`. **Faux avant l'audit** : il
  manquait `svelte-kit sync`.
- [x] `npm run build` produit `build/` — vérifié le 2026-12-12.
- [ ] `npm run tauri dev` ouvre la fenêtre — **non vérifié** : la machine de développement
  n'a pas encore les C++ Build Tools nécessaires à la compilation Rust.
- [x] `"strict": true` — vérifié le 2026-12-12 avec `tsc --showConfig`. **Faux avant l'audit** :
  le mode strict avait été retiré du `tsconfig.json` alors que l'ancien journal le disait actif.

## Écarts avec le PRD

- Version de l'application : `0.1.0` (le PRD d'origine demandait `1.0.0`, qui n'a pas de sens
  avant la v1).
- Le PRD d'origine parlait d'`allowlist`, notion de Tauri 1 ; Tauri 2 utilise les
  `capabilities`.

## Corrections de l'audit du 2026-12-12

- Mode strict réactivé ; script `prepare` ajouté.
- `tailwind.config.js` retiré : Tailwind v4 l'ignorait.
- Rust : commande d'exemple jamais enregistrée et plugin `shell` inutilisé retirés,
  `rust-version` passé à 1.77.2, capability `core:default` ajoutée.
- Layout passé en syntaxe Svelte 5, lien vers un favicon inexistant retiré.

## Suites

- Vérifier `npm run tauri dev` une fois les C++ Build Tools installés, puis commiter
  `src-tauri/Cargo.lock`.
- Vérifier si `default = ["custom-protocol"]` dans `Cargo.toml` empêche `tauri dev` d'utiliser
  le serveur Vite.
