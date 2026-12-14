# Phase 10 — Journal

## Résumé

En cours depuis le 2026-12-14. Le code de la phase est écrit et testé : bannière et jaquette
(domaine, migration 3, format d'export 2, API, interface), plateforme facultative, champs
manquants signalés, « Got it » avec son menu des sources. Les scénarios R10 sont dans le guide
de recette. Restent : la fusion de la migration 3 dans la migration 1, puis la recette sur
l'application installée.

Fusion faite le 2026-12-14, sur l'accord du propriétaire (option A : fusion avant la recette,
qui se joue sur la version livrée).

Terminée le 2026-12-14 en version 0.2.0. La recette est réduite, sur décision du propriétaire,
aux essais qu'il a faits sur l'application installée (PRD, « Changements de périmètre »).
`main` (workflow de release GitHub Actions) a été fusionné dans la branche avant la clôture.

## Décisions du plan (validées par le propriétaire, 2026-12-14)

- **D1 Périmètre** : bannière et jaquette, « Got it » qui demande la source, plateforme
  facultative, signalement des champs manquants. L'ajout d'une valeur depuis la fiche reste dans
  les Suites du LOG 09.
- **D2 Images existantes** : rangées selon l'hôte de l'URL. `media.rawg.io` va dans la bannière,
  le reste reste dans la jaquette. Même règle pour la migration et pour la conversion des
  exports de version 1.
- **D3 Images des API** : RAWG donne la bannière (`background_image`). IGDB donne la jaquette
  (`cover`) et la bannière (premier `artworks`, à défaut première `screenshots`).
- **D4 Podium** : la jaquette, à défaut la bannière ; le cadre passe en portrait.
- **D5 Migrations** : développement avec une migration 3. Une fois la phase validée et les tests
  verts, elle est fusionnée dans la migration 1 pour livrer un historique propre (voir le PRD,
  « Migrations : développement puis livraison »). Vérifié dans les sources avant de le décider :
  - sqlx 0.9.1 active les clés étrangères par défaut (`sqlx-sqlite`, `options/mod.rs`) et
    applique chaque migration dans une transaction ; `PRAGMA foreign_keys=OFF` y est sans effet ;
  - tauri-plugin-sql 2.7.0 crée un `Migrator` sans option : une migration déjà appliquée dont
    la somme de contrôle a changé est refusée (`VersionMismatch`, `sqlx-core`,
    `migrate/migrator.rs`).
  Conséquence : la base actuelle du propriétaire passera par un export et un import.
- **D6 Plan d'implémentation** : documentation ; domaine ; infrastructure (migration 3, format
  d'export version 2, API) ; application (`setOwned` avec source, plateforme facultative,
  filtre) ; interface ; fusion des migrations ; recette sur l'application installée ; clôture.

## Critères d'acceptation

- [x] Documentation — `domain-model.md` (champs `bannerUrl`, `coverUrl` et `platformId`,
  signalement), `data-safety.md` (tableau des versions du format, conversion 1 → 2),
  `api-providers.md` (images de RAWG et d'IGDB) : commit f255a6e.
- [x] Développement de la migration 3 — `migration-phase10.spec.ts` : base de la migration 2
  avec 4 jeux et 3 lignes de genres, clés étrangères actives, migration dans `BEGIN`/`COMMIT` ;
  jeux et genres identiques, autres champs inchangés, images rangées selon l'hôte (une URL qui
  contient `media.rawg.io` sans commencer par `https://media.rawg.io/` reste la jaquette),
  plateforme vide acceptée, plateforme inconnue refusée, suppression en cascade toujours
  active, aucune table de travail restante. Le premier test établit le fait de départ : dans
  une transaction, `PRAGMA foreign_keys=OFF` laisse les clés étrangères à 1.
  **Contre-épreuve** : sans la mise de côté de `game_genres`, 2 tests échouent (« keeps every
  game and every genre », « still removes the genres ») ; migration remise ensuite.
- [x] Format d'export — `backup-schema.spec.ts` : un fichier de version 1 est converti (image
  RAWG → bannière ; IGDB, autre URL ou vide → jaquette ; autres champs identiques ;
  plateforme toujours exigée en version 1), version 3 refusée avec « reads up to 2 ». Aller-
  retour en version 2 sans perte avec `fullLibrary` (deux images, un jeu sans plateforme).
  `recette-data.spec.ts` lit toujours `recette-20-jeux.json` (version 1).
- [x] Images des API — `rawg-provider.spec.ts` (`background_image` → bannière, jaquette vide),
  `igdb-provider.spec.ts` (jaquette ; bannière du 1ᵉʳ artwork, sinon de la 1ʳᵉ capture, sinon
  vide ; requête avec `artworks.image_id` et `screenshots.image_id`), `enrichment.spec.ts` et
  `metadata.spec.ts` (chaque image remplie si vide, remplacée seulement si cochée).
  Limite : les réponses IGDB enregistrées (`fixtures/igdb`) datent d'avant ces champs ; la
  bannière d'IGDB est testée sur une réponse écrite à la main, et sera vue en vrai en R10-2.
- [x] Affichage des images — `GameSheet.spec.ts` (bannière et jaquette dans la fiche ; bandeau
  uni sans bannière ; carte : jaquette, sinon bannière), `ListsPage.spec.ts` (choix d'un
  candidat RAWG : sa bannière), `RankingPage.spec.ts` (podium : jaquette, sinon bannière,
  sinon l'initiale).
- [x] « Got it » — `rank-order.spec.ts`, `setOwned.spec.ts` (source donnée en un
  enregistrement ; source archivée, inconnue, ou pour un jeu qui ne devient pas possédé :
  refus, rien d'enregistré), `ListsPage.spec.ts` (menu des seules sources actives puis « No
  source yet », focus sur la 1ʳᵉ entrée ; Échap et clic à côté ne changent rien, le focus
  revient au bouton ; source choisie et message qui la nomme, jeu classé ou terminé ; sans
  source ; échec affiché sans message de succès).
- [x] Plateforme facultative — `game.spec.ts`, `snapshot.spec.ts`, `addGame.spec.ts`,
  `gameForm.spec.ts` (seul le titre est exigé ; vider la plateforme est un changement),
  `filterGames.spec.ts` (`null` trouve les jeux sans plateforme, seul ou avec une autre),
  `ListsPage.spec.ts` (ajout sans plateforme), `GameSheet.spec.ts` (enregistrement sans
  plateforme), `RankingPage.spec.ts` (filtre « No platform »).
- [x] Champs manquants signalés — `GameSheet.spec.ts` (« Not set yet » sous « Platform », lié par
  `aria-describedby` ; sous « Source » pour un jeu possédé seulement, et plus dès qu'une source
  est choisie), `ListsPage.spec.ts` (marques « No platform » et « No source » ; aucune sur une
  carte complète ni sur la liste de souhaits), `RankingPage.spec.ts` (marques sur le podium,
  aucune dans le tableau).
- [x] Livraison : fusion de la migration 3 dans la migration 1 — commit 6fd5ac3. Avant la
  fusion, la structure construite par les migrations 1, 2 et 3 (colonnes, clés étrangères,
  index avec leur collation) est enregistrée dans
  `src/tests/fixtures/schema/before-folding-phase-10.json`. Les dossiers de migrations sont
  vidés et régénérés par drizzle-kit depuis `schema.ts` (`0000_init`, puis `0001` en
  `--custom`, dont le SQL d'origine est remis : `cmp` identique octet pour octet). Le nouveau
  `0000_init.sql` ne diffère de l'ancien que par `platform_id` sans `NOT NULL` et la colonne
  `banner_url`. `migration-history.spec.ts` : deux migrations dans le journal, structure
  identique à l'enregistrement. **Contre-épreuve** : sans `banner_url` dans `0000_init.sql`, le
  test échoue ; fichier remis. `migrations.rs` n'a plus que les versions 1 et 2 ; `cargo test`
  passe. Les tests de la migration 3 (`migration-phase10.spec.ts`) sont retirés avec elle ;
  leur preuve reste ci-dessus.
- [x] Recette sur l'application installée, réduite sur décision du propriétaire. Retours du
  propriétaire, 2026-12-14, sur l'installateur du commit 6fd5ac3 (base neuve, migrations
  fusionnées) :
  - import de `recette-20-jeux.json` (format version 1) : réussi ;
  - ajout d'un jeu sans plateforme ni source : réussi (partie de R10-3) ;
  - « Got it » ouvre le menu des sources (partie de R10-5).
  Non joués : R10-1, R10-2, R10-4, R10-6, R10-7 et la fin de R10-3 et R10-5. Ils restent dans le
  guide pour une prochaine recette.
- [x] `npm run check`, `npm run test:coverage` et `cargo test` à la clôture — voir
  Vérifications, « Clôture ».

## Écarts avec le PRD

- La migration générée par drizzle-kit était fausse sur deux points, en plus du risque prévu :
  son `INSERT … SELECT` lisait `banner_url` dans l'ancienne table, où la colonne n'existe pas
  encore ; et elle comptait sur `PRAGMA foreign_keys=OFF`. Réécrite à la main ; les `PRAGMA`
  sont retirés, puisqu'ils ne font rien sous sqlx et cacheraient le problème dans les tests
  (better-sqlite3 applique les migrations hors transaction).
- Les scénarios R05-1, R05-3, R05-4, R07-1, R07-5 et R07-9 du guide décrivaient l'ancien
  comportement ; ils sont révisés (mention « révisé en phase 10 »).
- R10-0 n'a pas été joué comme écrit (2026-12-14) : le propriétaire a désinstallé la 0.1.0 et
  installé la nouvelle version, sans export ni mise à l'abri préalable. `%APPDATA%\com.nextgame.app`
  a été vidé à la désinstallation (sans doute par la case de suppression des données du
  désinstalleur, non vérifié) : base de recette 09 remplacée, `settings.json` (donc la clé RAWG)
  remis à zéro.
  Les vraies données ne sont pas perdues : le dossier
  `com.nextgame.app.avant-recette-2026-12-13` mis à l'abri en phase 09 est dans la Corbeille,
  intact (SHA-256 vérifiés, identiques au LOG 09 : `nextgame.db` FCEF77B9…598C89, `-shm`
  FD4C9FDA…9389EB, `-wal` vide). Ce fichier ne s'ouvre pas dans la 0.2.0 (somme de contrôle de
  la migration 1 changée) : il doit passer par un export depuis la 0.1.0 avant d'être importé
  dans la 0.2.0 (hors phase, voir Suites).
  `nextgame-export-2026-12-13.json` sur le Bureau n'est pas une copie des vraies données : c'est
  le fichier rendu invalide exprès en recette 09 (2 jeux, JSON cassé).

## Vérifications

### Démarrage, 2026-12-14 (commit 112ce9d, avant tout changement)

- `npm run check` (PowerShell) : typecheck sans erreur ni avertissement (1503 fichiers) ;
  74 fichiers de test, 949 tests passés.

### Code de la phase, 2026-12-14 (commit 1374120 et tests suivants)

- `npm run check` (PowerShell) : typecheck sans erreur ni avertissement (1509 fichiers) ;
  75 fichiers de test, 985 tests passés.
- `npm run test:coverage` : 100 % (1245 instructions, 651 branches, 490 fonctions,
  1063 lignes).
- `cargo test` : 5 passés (la migration 3 est embarquée dans `migrations.rs`).

### Après la fusion des migrations, 2026-12-14 (commit 6fd5ac3)

- `npm run check` : typecheck sans erreur ni avertissement (1510 fichiers) ; 75 fichiers de
  test, 981 tests passés (les 6 tests de la migration 3 retirés, 2 ajoutés).
- `npm run test:coverage` : 100 % (1245 instructions, 651 branches, 490 fonctions,
  1063 lignes).
- `cargo test` : 5 passés.
- `npm run tauri build` (commit 6fd5ac3) : succès en 2 min 21 s ;
  `src-tauri\target\release\bundle\nsis\NextGame_0.1.0_x64-setup.exe` (2,83 Mio) et
  `…\msi\NextGame_0.1.0_x64_en-US.msi` (3,68 Mio).

### Clôture, 2026-12-14 (code du commit 22d5255, version 0.2.0)

- `npm run check` : typecheck sans erreur ni avertissement (1510 fichiers) ; 75 fichiers de
  test, 981 tests passés.
- `npm run test:coverage` : 100 % (1245 instructions, 651 branches, 490 fonctions,
  1063 lignes).
- `cargo test` : 5 passés.
- `npm run tauri build` : succès en 3 min 51 s ;
  `src-tauri\target\release\bundle\nsis\NextGame_0.2.0_x64-setup.exe` (2,83 Mio) et
  `…\msi\NextGame_0.2.0_x64_en-US.msi` (3,68 Mio).
- `node scripts/check-release-version.mjs` (après la fusion de `main`) : `0.2.0`, identique
  dans les trois fichiers. La fusion de `main` n'ajoute que le workflow, sa documentation et ce
  script, hors de `src/`.

## Suites

- Lancé depuis Git Bash (`cd /d/...`), vitest échoue au chargement de 43 fichiers de test
  (« Cannot read properties of undefined (reading 'config') ») ; depuis PowerShell, tout passe.
  Probablement la lettre du lecteur vue en `D:` et `d:`, qui fait charger deux fois le moteur de
  vitest. À noter dans `development.md` si cela se confirme.
- ~~La version reste `0.1.0`~~ : passée à `0.2.0` le 2026-12-14 sur décision du propriétaire
  (PRD, « Changements de périmètre »).
- Vraies données du propriétaire : sortir `com.nextgame.app.avant-recette-2026-12-13` de la
  Corbeille, l'exporter avec la 0.1.0 (ou un script de conversion), puis l'importer dans la
  0.2.0 (scénario R10-7).
- Le désinstalleur peut supprimer les données de l'application sans qu'un export ait été
  proposé avant (voir Écarts, R10-0). À étudier dans une phase suivante : proposer ou faire un export
  automatique hors de `%APPDATA%` avant une mise à jour qui change le schéma.
