# Phase 02 — Journal

Terminée le 2026-12-12 : les 8 critères sont vérifiés.

## Résumé

Jeux et listes paramétrables sont enregistrés dans SQLite depuis la webview :
`tauri-plugin-sql` 2.7 exécute les requêtes que Drizzle (`sqlite-proxy`) construit, et les
migrations générées par `drizzle-kit` sont embarquées dans Rust et appliquées au chargement de
la base. Les écritures de plusieurs lignes passent par une commande Rust, `run_batch`, qui les
exécute dans une seule transaction. Toute ligne lue repasse par les factories du domaine.

## Atomicité : choix retenu et justification

Option 3 du PRD, une commande Rust (`src-tauri/src/batch.rs`), choisie sans coder les essais 1
et 2 (changement de périmètre validé). Preuve, tirée du code de `tauri-plugin-sql` 2.7.0 :

- seules les commandes `load`, `execute`, `select` et `close` existent : ni transaction ni lot ;
- `execute` et `select` exécutent leur requête sur le pool (`pool.execute(query)`), dont la
  taille par défaut est de 10 connexions (`sqlx-core` 0.9.1, `pool/options.rs`) : un `BEGIN`
  et un `COMMIT` envoyés en deux appels peuvent partir sur deux connexions (option 1) ;
- un `BEGIN … COMMIT` en un seul appel (option 2) laisserait, si une instruction échoue au
  milieu, une transaction ouverte sur une connexion rendue au pool ;
- `DbInstances` et `DbPool::Sqlite(Pool<Sqlite>)` sont publics : `run_batch` ouvre une vraie
  transaction `sqlx` sur le pool du plugin, annulée automatiquement si une instruction échoue.

Autres faits relevés dans le code et utilisés :

- les clés étrangères sont actives sur chaque connexion du plugin : `sqlx-sqlite` 0.9.1 met
  `foreign_keys = ON` par défaut (`options/mod.rs`, ligne 188), et le plugin ne le change pas ;
- le plugin lie **tous** les nombres en `f64` ; SQLite les remet en entiers dans les colonnes
  `INTEGER`. `run_batch` lie les entiers en `i64`.

## Critères d'acceptation

- [x] Tests des repositories sur SQLite en mémoire, chaque méthode des deux ports :
  `src/tests/infrastructure/game-repository.spec.ts` (`findAll`, `findById`, `save`,
  `saveAll`, `delete`, `replaceAll`) et `reference-list-repository.spec.ts` (`findAll`,
  `findById`, `save`), sur `better-sqlite3` derrière le même `createDatabase` que l'application.
- [x] Un jeu enregistré puis relu est identique : test « is identical, every field, genre order
  and mode order included » (`toEqual` sur l'objet complet), plus les cas valeurs à zéro et
  jeu terminé sans rang.
- [x] `saveAll` et `replaceAll` qui échouent au milieu ne modifient rien : tests « changes
  nothing when a statement fails in the middle » et « keeps the previous games when the
  replacement fails in the middle ».
- [x] Clés étrangères actives : tests « refuses a platform that does not exist » (repository)
  et « refuses a game that references a platform that does not exist » (SQL direct). Confirmé
  dans l'application (voir « Essai dans l'application »).
- [x] Valeurs initiales sur une base neuve : tests de `database.spec.ts` (4 plateformes,
  10 sources, 34 genres, dans l'ordre de domain-model.md). Constaté aussi dans la vraie base
  créée par `npm run tauri dev` le 2026-12-12 (lecture seule avec `better-sqlite3`) :
  `_sqlx_migrations` contient les versions 1 (`init`) et 2 (`seed_reference_lists`) avec
  `success = 1`, et les tables contiennent 4, 10 et 34 entrées.
- [x] `npm run tauri dev` : un jeu créé depuis la console survit à un redémarrage. Vérifié
  par le propriétaire du projet (voir « Essai dans l'application ») : « Essai persistance »
  créé, application fermée puis relancée, `games.findAll()` renvoie `['Essai persistance']`.
- [x] Emplacement réel de `nextgame.db` documenté dans data-safety.md :
  `%APPDATA%\com.nextgame.app\nextgame.db`, constaté le 2026-12-12.
- [x] `npm run check` passe : 278 tests (sortie plus bas).

## Essai dans l'application (2026-12-12)

Fait par le propriétaire du projet dans la console de `npm run tauri dev`, avec les
repositories exposés sur `window.__nextgame` :

- un jeu « Essai persistance » enregistré avec `games.save` ;
- `games.saveAll([jeu valide, jeu dont la plateforme n'existe pas])` refusé avec
  `Statement 2 failed, nothing was saved: error returned from database: (code: 787) FOREIGN
  KEY constraint failed` ;
- lecture de `nextgame.db` en lecture seule juste après : la table `games` ne contient que
  « Essai persistance » ; le jeu valide du lot refusé n'a pas été enregistré.

Le lot est donc bien annulé en entier par `run_batch`, et les clés étrangères sont actives sur
les connexions du plugin.

Une première tentative a échoué (`window.__nextgame` indéfini) : l'extrait avait été collé
avant la fin du chargement de la base, signalé par la ligne « NextGame (dev): repositories and
factories available ».

Après redémarrage de l'application :

```
Jeux relus après redémarrage : ['Essai persistance']
Jeux restants après nettoyage : 0
```

Les jeux d'essai ont été supprimés avec `games.delete` ; la base de l'application contient de
nouveau 0 jeu et 0 ligne dans `game_genres` (vérifié en lecture seule).

## Écarts avec le PRD

- `skipLibCheck` réactivé dans `tsconfig.json` : les fichiers de déclaration de drizzle-orm
  0.45 ne passent pas le typecheck de TypeScript 5.9 (types `gel` absents, contraintes
  génériques). Notre code reste entièrement vérifié.
- `rust-version` relevé de 1.77.2 à 1.94 (exigé par le plugin et `sqlx`) ; `tauri` 2.13
  demandait déjà 1.92.
- Ajouts que le PRD ne liste pas : `.gitattributes` qui fige les migrations en LF (sqlx
  vérifie leur somme de contrôle), et un test qui vérifie que chaque migration du journal de
  drizzle-kit est déclarée dans `src-tauri/src/migrations.rs`.
- `TauriSqlDriver` est testé avec le plugin et `invoke` simulés : ces tests vérifient la
  conversion des lignes et l'appel de `run_batch`, pas le plugin lui-même.

## Vérifications (2026-12-12)

Relancées à la clôture, sur la branche `phase/02-persistence`.

`npm run check` : 11 fichiers de test, 278 tests passés.

`npm run test:coverage` (domaine et infrastructure) :

```
Statements   : 100% ( 283/283 )
Branches     : 100% ( 185/185 )
Functions    : 100% ( 101/101 )
Lines        : 100% ( 233/233 )
```

`npm run build` : « Wrote site to "build" ✔ done ».

`cargo check` : aucun avertissement. `npm run tauri dev` : compilation, puis
`Running target\debug\nextgame.exe` ; la fenêtre s'ouvre (constaté par le propriétaire).

Dépendances (skill `dependency-compatibility`) : `npm audit` inchangé avant et après, 0
vulnérabilité en production, les 8 mêmes en dev (`@sveltejs/kit` high, `drizzle-kit`, `vite`,
`esbuild`… déjà présentes). Une seule version de `sqlx` (0.9.1) dans l'arbre Rust.

## Suites

- Drizzle enveloppe l'erreur d'une requête simple dans une `DrizzleQueryError` (« Failed
  query: … », avec les paramètres) ; la raison SQLite est dans `cause`. Les phases 03 et 06
  doivent montrer la cause à l'utilisateur, et ne pas journaliser le message complet, qui
  contient les données.
- L'index unique `COLLATE NOCASE` ne replie la casse que pour l'ASCII : `assertUniqueLabel`
  du domaine reste la règle, à appeler dans les use cases.
- `findAll` des jeux fait deux lectures (jeux puis genres) sans transaction : sans risque tant
  que l'application n'a qu'une fenêtre.
- Sous Linux, la base (`~/.config`) et les sauvegardes (`~/.local/share`) ne sont pas dans le
  même dossier : à garder en tête pour la phase 04.
