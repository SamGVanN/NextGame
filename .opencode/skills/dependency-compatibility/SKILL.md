---
name: Compatibilité des dépendances
description: Vérifie la compatibilité des packages et librairies du repo lors d'un changement de version (npm, Tauri/Rust, peer deps, breaking changes, build/tests).
---

# Vérification de compatibilité des dépendances

Utilise ce skill quand une dépendance change de version (upgrade/downgrade/ajout/remplacement) ou quand l'utilisateur demande l'impact de compatibilité.

## Contexte du repo

- Frontend/outil: Node + npm (`package.json`, `package-lock.json`), SvelteKit/Svelte 5, Vite, Vitest, TypeScript.
- Desktop: Tauri v2 (`src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`).
- Côté Rust: crates dans `src-tauri/Cargo.toml` (tauri, plugins, serde, etc.).

## Workflow

1. **Identifier le changement**
   - Inspecte le diff et les manifests:
     - `git diff -- package.json package-lock.json src-tauri/Cargo.toml src-tauri/Cargo.lock`
     - Lis les fichiers concernés.
   - Pour chaque package modifié, note: écosystème (npm/crate), version avant/après, type (runtime/dev/build), et où il est utilisé.

2. **Cartographier l'usage dans le code**
   - Cherche les imports/usages réels pour évaluer la surface impactée:
     - `rg -n "from ['\"]<pkg>|require\(['\"]<pkg>|<pkg>" src src-tauri/src`
   - Repère les API susceptibles d'être touchées (options/config, chemins d'import, comportements).

3. **Vérifier les contraintes de compatibilité**
   - **npm**: contrôle `engines`, `peerDependencies`, et alignement des versions couplées.
     - Exemples à surveiller dans ce repo: `@sveltejs/kit` ↔ `svelte`/`vite`/adapter, `@tauri-apps/api` ↔ `tauri` (Rust) v2, `drizzle-orm` ↔ `drizzle-kit`, `vitest` ↔ `@vitest/ui`, `better-sqlite3` ↔ Node.
     - Commandes utiles: `npm ls <pkg>` ; `npm install --package-lock-only --ignore-scripts` (pour détecter des conflits peer/résolution sans builder).
   - **Rust/Tauri**: vérifie la cohérence de major/minor avec l'écosystème Tauri v2 et les plugins.
     - Commandes utiles (depuis `src-tauri/`): `cargo update -p <crate> --dry-run` ; `cargo tree -i <crate>` (si disponible) ; `cargo metadata --format-version=1`.
   - **Règle Tauri**: le JS `@tauri-apps/api` et la crate `tauri`/plugins doivent rester sur des versions compatibles (même génération v2).

4. **Consulter les notes de rupture**
   - Pour le package ciblé, lis le changelog/release notes/migration guide de la version cible (et versions intermédiaires si saut majeur).
   - Utilise `websearch`/`webfetch` si nécessaire pour confirmer les breaking changes et la matrice de compatibilité officielle.
   - Ne suppose pas: cite la source ou la preuve (message d'erreur, contrainte peer, doc).

5. **Valider par l'exécution (preuves locales)**
   - Lance les vérifications les plus pertinentes (privilégie ciblé puis large):
     - `npm run typecheck`
     - `npm run test`
     - `npm run build`
     - `cd src-tauri && cargo check` (si le changement touche Rust/Tauri)
   - Ne lance pas de serveur de dev long en arrière-plan sauf demande explicite. Signale les vérifications non exécutées.

6. **Rapport de compatibilité**
   - Donne un verdict par dépendance: **compatible**, **compatible avec adaptations**, ou **incompatible**.
   - Inclus: preuves (commandes/résultats), breaking changes pertinents, fichiers/usages impactés, adaptations requises, et version recommandée.
   - Si risque/incertitude: propose la version la plus sûre (généralement dernier patch/minor compatible) et les étapes de migration.

## Notes

- Préfère les versions qui respectent les contraintes existantes du projet (Node >=20, Tauri v2).
- Ne change pas de dépendances non liées. Ne masque pas un conflit avec `--force`/`--legacy-peer-deps` sans l'indiquer explicitement.
- Si une mise à jour touche le cœur (Svelte/Vite/Tauri/SQLite/Drizzle), traite-la comme changement à risque et valide le build complet.