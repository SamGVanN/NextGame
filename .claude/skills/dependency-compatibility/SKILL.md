---
name: dependency-compatibility
description: À utiliser quand une dépendance est ajoutée, mise à jour ou remplacée (npm ou Rust), ou quand on demande l'impact d'une mise à jour. Vérifie les peer dependencies, l'alignement des versions Tauri npm/Rust, les changements cassants, puis le build et les tests.
---

# Vérification de compatibilité des dépendances

Utilise ce skill quand une dépendance change de version (upgrade/downgrade/ajout/remplacement) ou quand l'utilisateur demande l'impact de compatibilité.

## Contexte du repo

- Frontend/outil: Node + npm (`package.json`, `package-lock.json`), SvelteKit/Svelte 5, Vite, Vitest, TypeScript.
- Frontend buildé avec `@sveltejs/adapter-static` : pas de serveur Node en production ; les avis serveur SvelteKit ne sont pas embarqués dans l'app Tauri.
- Desktop: Tauri v2 (`src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`).
- Côté Rust: crates dans `src-tauri/Cargo.toml` (tauri, plugins, serde, etc.).

## Workflow

1. **Identifier le changement**
   - Inspecte le diff et les manifests:
     - `git diff -- package.json package-lock.json src-tauri/Cargo.toml src-tauri/Cargo.lock`
     - Lis les fichiers concernés.
   - Pour chaque package modifié, note: écosystème (npm/crate), version avant/après, type (runtime/dev/build), et où il est utilisé.
   - Relève un baseline avant modification : `npm audit --json` et `npm audit --omit=dev --json` (avant le `npm install`, ou dans une copie temporaire) pour distinguer les vulnérabilités préexistantes des nouvelles.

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

6. **Auditer les vulnérabilités npm (obligatoire si `package.json`/`package-lock.json` change)**
   - Ne te contente pas du résumé affiché par `npm install`. Sépare toujours production et dev :
     - `npm audit --json`
     - `npm audit --omit=dev --json`
     - `npm audit fix --dry-run` (simulation uniquement, n'applique rien)
   - Pour chaque vulnérabilité, note :
     - la sévérité (`critical`/`high`/`moderate`/`low`) ;
     - **prod vs dev** : une faille dans `dependencies` est embarquée ; une faille dans `devDependencies` ne l'est pas ;
     - **directe vs transitive** : `npm ls <pkg>` pour retrouver le chemin ;
     - **réellement importée** : `rg -n "from ['\"]<pkg>|require\(['\"]<pkg>" src` ;
     - **exposition** : runtime Tauri, dev server, CLI de migration, ou code serveur SvelteKit (non embarqué avec `adapter-static`).
   - Règles de décision :
     - `high`/`critical` en **production** et **utilisé** → bloquant, corriger avant de merger.
     - `high` en production mais **non utilisé** → corriger maintenant si le coût est faible (souvent avant que le code n'en dépende).
     - `high` en **dev/tooling** → corriger ou documenter ; ce n'est pas livré aux utilisateurs.
     - Avis **serveur SvelteKit** avec `adapter-static` → non exploitable dans l'app packagée ; peut être différé avec justification écrite.
     - `npm audit fix` ne corrige que le semver-compatible : vérifier les `high` **restants**, pas seulement le total.
     - `npm audit fix --force` est interdit sans validation explicite : il peut cascader des majeures (ex. SvelteKit 3 → Vite 8 + TypeScript 6/7 + plugin 7 + adapter 4).
     - Si un `--force` semble nécessaire, faire des bumps ciblés et simuler dans un dossier temporaire avant de toucher au repo.
   - Dans le rapport, donne toujours le total **prod** et le total **dev** séparément, les `high` restants avec la raison, et les commandes exactes exécutées.

7. **Rapport de compatibilité**
   - Donne un verdict par dépendance: **compatible**, **compatible avec adaptations**, ou **incompatible**.
   - Inclus: preuves (commandes/résultats), breaking changes pertinents, fichiers/usages impactés, adaptations requises, et version recommandée.
   - Sépare toujours le bilan d'audit **production** (`--omit=dev`) du bilan **dev/tooling**.
   - Liste les `high`/`critical` restants avec la raison et la décision (corrigé, reporté, risque accepté).
   - Si risque/incertitude: propose la version la plus sûre (généralement dernier patch/minor compatible) et les étapes de migration.

## Notes

- Préfère les versions qui respectent les contraintes existantes du projet (Node >=22.12, voir `package.json` → `engines`, Tauri v2).
- Ne change pas de dépendances non liées. Ne masque pas un conflit avec `--force`/`--legacy-peer-deps` sans l'indiquer explicitement.
- Ne traite jamais un total `npm audit` brut comme un verdict : sépare prod/dev, vérifie l'usage réel et l'exposition (runtime vs dev server vs serveur SvelteKit).
- Si une mise à jour touche le cœur (Svelte/Vite/Tauri/SQLite/Drizzle), traite-la comme changement à risque et valide le build complet.