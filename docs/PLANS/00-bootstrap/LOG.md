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
- [x] `npm run tauri dev` ouvre la fenêtre qui affiche « Work in Progress » — vérifié le
  2026-12-12 après installation des C++ Build Tools. La webview est bien connectée au serveur
  Vite (`localhost:5173`), donc le rechargement à chaud fonctionne.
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

## Vérification Tauri du 2026-12-12

- `cargo build` : réussi sans avertissement.
- Premier `tauri dev` : avertissement de versions incohérentes (crate `tauri` 2.13.0,
  `@tauri-apps/api` 2.12.2). `@tauri-apps/api` et `@tauri-apps/cli` passés en 2.13.0 ;
  `npx tauri info` ne signale plus rien. `src-tauri/Cargo.lock` est désormais commité.
- `default = ["custom-protocol"]` dans `Cargo.toml` ne gêne pas le mode dev (connexion à Vite
  constatée).

## Suites

Aucune.
