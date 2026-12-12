# Phase 04 — Journal

Terminée le 2026-12-12 : les 6 critères sont vérifiés, par des tests automatiques. Les essais
manuels (migration de test, export et import avec les vrais plugins) sont reportés à la recette
de la phase 09, scénarios R04-1 à R04-7 du
[guide de recette](../phase-09-recette/GUIDE.md) (changement de périmètre validé).

## Résumé

L'export écrit les trois listes (archivées comprises) et les jeux dans le format unique
`nextgame-backup` v1. L'import et la restauration suivent tous les deux le même déroulement :
- vérification complète du fichier (Zod, factories du domaine, règles qui portent sur
  plusieurs objets) ;
- sauvegarde automatique de l'état actuel, puis rotation à 30 ;
- remplacement des quatre tables en une seule transaction (`run_batch`).

Au démarrage, Rust copie la base avec `VACUUM INTO` si des migrations sont en attente, avant de
créer la fenêtre qui les appliquera.

## Vérifications préalables (code des plugins)

- `tauri-plugin-dialog` 2.9.0, `src/commands.rs` : `open` (lignes 162 à 198) et `save` (ligne
  252) ajoutent le fichier choisi au scope fs (`window.try_fs_scope()` puis `allow_file`).
- `tauri-plugin-fs` 2.8.0, `src/commands.rs`, `resolve_path` : un chemin est accepté s'il est
  dans ce scope d'exécution **ou** dans celui des capabilities
  (`fs_scope.scope.is_allowed(&real_path) || scope.is_allowed(&real_path)`). L'export vers un
  fichier choisi marche donc sans ouvrir le disque dans `capabilities/default.json`, qui ne
  donne que `$APPDATA/backups`.
- `tauri` 2.13.0, `src/app.rs`, `fn setup` (ligne 2890) : les fenêtres de la config sont créées
  **avant** le `setup` de l'application. La fenêtre est donc passée en `"create": false` et
  créée dans `setup` après la copie. Sans cela, la page pouvait ouvrir la base (et la migrer)
  avant la copie.
- `sqlx-sqlite` 0.9.1, `options/mod.rs` : `journal_mode` n'est pas fixé (mode `DELETE` par
  défaut), et le plugin SQL ne le change pas.

## Critères d'acceptation

- [x] Export puis import redonne exactement les mêmes données :
  `src/tests/infrastructure/backup-round-trip.spec.ts`, test « gives back exactly the same
  data, lists and archived entries included ». Le circuit complet est utilisé :
  - SQLite réel pour les données ;
  - vrais `FsBackupFile` et `FsBackupStorage` ;
  - vrai format de fichier.
  Seul le plugin fs est remplacé par un disque en mémoire. La base cible contenait un autre
  jeu avant l'import. La bibliothèque de test (`src/tests/helpers/library.ts`) a une entrée
  archivée dans chaque liste, encore utilisée par un jeu, et un jeu avec tous ses champs
  remplis. On compare `readAll()` des deux bases avec `toEqual`.
- [x] Fichier invalide refusé sans rien modifier, avec un message qui nomme le problème. Même
  fichier de test, « is refused without changing anything… », un cas par exemple du PRD.
  Après chaque refus, la base est relue (identique) et aucune sauvegarde automatique n'a été
  créée. Messages vérifiés :
  - JSON cassé : `The file is not valid JSON: …`
  - champ manquant : `data.games.0.platformId: …`
  - genre absent : `Game "Elden Ring" (…) uses e3000000-…-000000000001, which is not in genres`
  - version inconnue : `This file comes from a newer version of NextGame…`
  Les cas plus fins (autres formats, versions 0, 1.5, "1", statut inconnu, note hors grille,
  rang d'un jeu terminé, libellé vide, identifiant non UUID, doublons, rangs non contigus) sont
  dans `backup-schema.spec.ts` et `src/tests/domain/snapshot.spec.ts`.
- [x] Sauvegarde automatique avant le remplacement ; si elle échoue, l'import s'arrête :
  `src/tests/application/use-cases/backups.spec.ts`.
  - « replaces the whole library and keeps the previous one in an automatic backup » : la
    sauvegarde contient l'état d'avant.
  - « stops before replacing anything when the automatic backup fails » : `failNext('write')`,
    base inchangée.
  - Même chose quand la rotation échoue.
- [x] Rotation : test « keeps the 30 most recent automatic backups and never touches other
  files ». Il part de 30 anciennes sauvegardes, plus `export.json`, `auto_backup.json`,
  `pre-migration_…_v2.db` et `Auto_2020-….json`. Après un import, il reste les 29 plus récentes
  des anciennes, la nouvelle, et tous les autres fichiers.
- [x] Copie de la base avant migration, critère modifié (essai manuel reporté en phase 09).
  La copie est couverte par 5 tests `cargo test` (`pre_migration_backup.rs`) :
  - pas de base ;
  - base à jour ;
  - migration en attente (copie `pre-migration_…_v2.db` relue : elle contient les données) ;
  - base sans table de migrations ;
  - dossier impossible à créer.
  Le câblage est couvert par `src/tests/infrastructure/tauri-config.spec.ts` (6 tests) :
  - fenêtre non créée par la config ;
  - fenêtre créée dans `setup` après la copie ;
  - même fichier de base que la webview ;
  - copie dans `<appDataDir>/backups` ;
  - capabilities limitées au dossier des sauvegardes.
- [x] `npm run check` passe : 488 tests (sortie plus bas).

## Écarts avec le PRD

- Le port `BackupStorage` manipule des `DataSnapshot` au lieu d'un texte opaque, pour que les
  use cases ne voient jamais le format (même logique que la décision D2).
- `read` lève `NotFoundError` au lieu de renvoyer `null`.
- `listAutoBackups` renvoie aussi `problem` : une sauvegarde illisible reste dans la liste
  avec la raison au lieu d'être cachée.
- `importBackup` et `restoreAutoBackup` renvoient le nom de la sauvegarde automatique qui
  contient l'état d'avant, pour pouvoir le dire à l'utilisateur.
- L'écriture via un fichier temporaire puis renommage, proposée dans le plan, n'a pas été
  faite. Le cas visé (arrêt brutal en pleine écriture d'une sauvegarde) est improbable pour
  une app personnelle, et un fichier tronqué apparaîtrait comme invalide dans la liste.
- `tauri.conf.json` : fenêtre `"label": "main", "create": false`, créée dans `setup` (voir les
  vérifications préalables).
- En développement, `window.__nextgame` expose aussi `dialog.open` et `dialog.save`, pour
  choisir les fichiers depuis la console.
- Ajouts que le PRD ne liste pas :
  - `src/domain/services/snapshot.service.ts` (`assertConsistentSnapshot`) ;
  - `src/application/services/autoBackup.service.ts` ;
  - `migrations::latest_version()` ;
  - aides de test `src/tests/helpers/library.ts` et `memoryDisk.ts`.
- Les messages d'erreur sont en anglais, comme dans les phases 01 à 03. Seule la boîte de
  dialogue d'échec de la copie avant migration est en français, car l'utilisateur la voit
  directement.

## Vérifications (2026-12-12)

Lancées depuis `d:\SamPerso\Repos\NextGame` (PowerShell), sur la branche `phase/04-backup`.

`npm run check` (relancé à la clôture) :

```
 Test Files  30 passed (30)
      Tests  488 passed (488)
```

`npm run test:coverage` (domaine, application et infrastructure) :

```
Statements   : 100% ( 605/605 )
Branches     : 100% ( 309/309 )
Functions    : 100% ( 220/220 )
Lines        : 100% ( 523/523 )
```

`npm run build` : « Wrote site to "build" ✔ done ».

`cargo test` : 5 tests passés. `cargo check` : aucun avertissement. Les permissions de
`capabilities/default.json` sont validées à la compilation par `tauri-build`.

Dépendances (skill `dependency-compatibility`) :
- `@tauri-apps/plugin-fs` 2.8.0 et `@tauri-apps/plugin-dialog` 2.9.0 dépendent de
  `@tauri-apps/api` ^2.13.0, déjà installé ;
- crates `tauri-plugin-fs` 2.8.0 et `tauri-plugin-dialog` 2.9.0 sur `tauri` 2.13.0 ;
- `npm audit` identique avant et après : 0 vulnérabilité en production, les 8 mêmes en dev.

`npm run tauri dev` : non lancé, essais reportés à la recette de la phase 09 (décision du
propriétaire).

**Piège rencontré** : lancés depuis Git Bash (`D:\…`, majuscule), tous les tests vitest
échouent au chargement avec `Cannot read properties of undefined (reading 'config')`, même un
test trivial. Lancés depuis un shell en `d:\…`, ils passent. La casse de la lettre de lecteur
fait charger deux instances de vitest.

## Après la clôture

2026-12-12, branche `fix/auto-backup-no-overwrite`, à la demande du propriétaire : une
sauvegarde automatique ne peut plus en écraser une autre. Avant, deux remplacements dans la
même seconde (impossible à la main, possible avec un bug) écrasaient sans rien dire l'état
d'avant le premier. Maintenant `FsBackupStorage.write` refuse un nom existant, avec un message
clair, et écrit avec `createNew: true` (le plugin refuse aussi un fichier créé entre-temps).
L'import ou la restauration s'arrête alors sans rien modifier. Tests ajoutés dans
`fs-backup.spec.ts` (2), `backups.spec.ts` (1) et `backup-round-trip.spec.ts` (1).
`npm run check` : 492 tests passés ; couverture à 100 % (607 instructions, 311 branches).

## Suites

- La phase 09 (recette) est créée avec son guide ; les critères « vérifié à la main dans
  `npm run tauri dev` » des phases 05 à 08 y sont reportés (changements de périmètre dans
  leurs PRD).

- Import en mode « compléter » (ajouter les jeux d'un fichier à la bibliothèque actuelle) :
  écarté de la V1 par le propriétaire. Il demanderait des règles de rapprochement (jeux par
  identifiant, listes par libellé, jeux importés en fin de liste). À rapprocher d'un futur
  import du classeur Excel, qui pose le même problème.
- Une coupure de courant juste après un import peut laisser la sauvegarde automatique dans le
  cache de Windows, pas encore sur le disque, alors que la base est déjà remplacée. L'écrire
  dans un fichier temporaire puis le renommer n'y change rien : il faudrait forcer l'écriture
  sur disque, ce que `tauri-plugin-fs` 2.8 ne propose pas. Non traité, risque accepté par le
  propriétaire.
- Les copies `pre-migration_….db` ne sont jamais supprimées. Les migrations sont rares, mais
  la phase 08 pourrait les montrer.
- `exposeForDebugging()` est appelé avec `void` dans `+layout.svelte` : un échec à l'ouverture
  de la base n'est visible que dans la console (déjà le cas en phase 02). La phase 06 doit
  l'afficher.
- Vitest et la casse de la lettre de lecteur (voir plus haut) : à noter dans development.md si
  cela gêne de nouveau.
