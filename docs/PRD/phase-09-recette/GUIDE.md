# Guide de recette — NextGame

Joué par le propriétaire du projet en phase 09, sur l'application installée sauf mention
contraire. Pour chaque scénario, noter dans le `LOG.md` de la phase 09 : conforme, ou
l'anomalie constatée (ce qui a été fait, ce qui était attendu, ce qui s'est passé).

## Avant de commencer

- **Mettre les données réelles à l'abri** : fermer NextGame et copier le dossier
  `%APPDATA%\com.nextgame.app` en entier. Le remettre en place à la fin si un scénario l'a
  modifié sans le prévoir.
- Chemins utiles (Windows) : base `%APPDATA%\com.nextgame.app\nextgame.db`, sauvegardes
  `%APPDATA%\com.nextgame.app\backups\`.
- Les scénarios marqués **[dev]** se jouent dans `npm run tauri dev` avec une modification
  temporaire du code, jamais commitée.
- L'interface de la V1 est en anglais (décision du 2026-12-13, traduction après la V1). Les
  scénarios écrits avant cette décision citent des libellés français : « Paramètres » =
  Settings, « Listes » = Lists, « Classement » = Ranking. Les phases 07 et 08 alignent les
  scénarios de leurs pages (et la phase 08 ceux de la phase 04) sur les libellés réels.

## Phase 04 — Sauvegardes

L'interface des sauvegardes arrive en phase 08 : ces scénarios passent par la page
« Paramètres », section « Données ».

### R04-1 Premier lancement

1. Renommer le dossier `%APPDATA%\com.nextgame.app` (pour simuler une installation neuve).
2. Lancer NextGame.

Attendu : la fenêtre s'ouvre ; `nextgame.db` est créée ; le dossier `backups\` ne contient
aucune copie `pre-migration_…`. Remettre ensuite le dossier d'origine.

### R04-2 Export vers un dossier quelconque

1. Exporter, et choisir un dossier hors de `%APPDATA%` (par exemple le Bureau).

Attendu : le fichier est créé ; il commence par `"format": "nextgame-backup"`, contient les
trois listes (entrées archivées comprises) et tous les jeux, et aucune clé d'API.

### R04-3 Import d'un export

1. Modifier un jeu, puis importer le fichier de R04-2 (confirmer l'avertissement).

Attendu : la modification a disparu (les données sont celles de l'export) ; une sauvegarde
`auto_<date>.json` est apparue dans la liste des sauvegardes, avec le bon nombre de jeux.

### R04-4 Import d'un fichier invalide

1. Copier le fichier de R04-2, le casser (supprimer une accolade), et l'importer.
2. Recommencer avec un fichier où `"version": 1` devient `"version": 2`.

Attendu : chaque import est refusé avec un message qui dit le problème ; aucune donnée ne
change ; aucune sauvegarde automatique n'est créée.

### R04-5 Restauration d'une sauvegarde automatique

1. Restaurer la sauvegarde créée en R04-3.

Attendu : les données d'avant l'import reviennent (la modification de R04-3) ; une nouvelle
sauvegarde automatique est créée.

### R04-6 Copie avant migration [dev]

Sur une **copie** des données (voir « Avant de commencer ») : sqlx enregistre chaque migration
appliquée, et une migration de test laissée dans la vraie base bloquerait la vraie migration
de même numéro.

1. Ajouter une migration de test (par exemple `CREATE TABLE recette_test (id INTEGER);`) à la
   fin de `src-tauri/src/migrations.rs`, avec le numéro suivant.
2. Lancer `npm run tauri dev`.

Attendu : avant l'ouverture de la fenêtre, `backups\pre-migration_<date>_v<N>.db` apparaît,
où `N` est la version d'avant ; cette copie ne contient pas la table `recette_test`, la base
la contient ; au lancement suivant, aucune nouvelle copie.

Ensuite : retirer la migration de test, remettre les données d'origine.

### R04-7 Échec de la copie avant migration [dev]

1. Même préparation que R04-6, mais remplacer le dossier `backups\` par un **fichier** nommé
   `backups`.
2. Lancer `npm run tauri dev`.

Attendu : une boîte de dialogue « NextGame n'a pas pu copier sa base de données… » donne la
cause ; aucune fenêtre de l'application ne s'ouvre ; la fermer quitte l'application ; la base
n'a pas reçu la migration de test.

Ensuite : supprimer le fichier `backups`, retirer la migration, remettre les données d'origine.

## Phase 05 — Métadonnées (API)

Les clés se saisissent dans la page « Paramètres », section « Accès aux API » (phase 08) ; la
recherche et l'application des métadonnées passent par la fiche d'un jeu (phase 07). Il faut
une clé RAWG (https://rawg.io/apidocs) et une application Twitch (https://dev.twitch.tv/console).

### R05-1 Recherche RAWG réelle, sans blocage CORS

1. Saisir la clé RAWG, puis « Tester ».
2. Dans « Ajouter un jeu », rechercher « Hollow Knight ».

Attendu : le test affiche que la clé est valide ; la recherche aboutit en quelques secondes,
sans erreur CORS ni « url not allowed » dans la console (F12). « Hollow Knight » est le seul
résultat de ce titre : il est retenu sans fenêtre de choix.

3. Rechercher « Doom », puis « witcher 3 ».

Attendu : une fenêtre liste les candidats (titre, date, jaquette, plateformes) ; rien n'est
appliqué avant qu'on en choisisse un. « Doom » a plusieurs jeux de ce titre, « witcher 3 »
aucun jeu de ce titre exact.

### R05-2 Clé absente, clé invalide, pas de réseau

1. Effacer la clé RAWG, enregistrer, lancer une recherche.
2. Saisir une clé fausse, « Tester ».
3. Remettre la bonne clé, couper le réseau (mode avion), « Tester ».

Attendu : 1. un message demande de saisir une clé RAWG dans Paramètres ; 2. « clé invalide » ;
3. « pas de réseau », distinct du cas 2. Dans les trois cas, la console (F12) ne contient
jamais la clé.

### R05-3 Application d'un candidat : seuls les champs vides

1. Créer un jeu « Hollow Knight » à la main, avec un Metascore de 50 et sans jaquette.
2. Rechercher ses métadonnées sur RAWG (« Hollow Knight » est retenu sans fenêtre), sans rien
   cocher.
3. Recommencer en cochant « Metascore ».

Attendu : 2. la jaquette, la date et l'identifiant RAWG sont remplis, le Metascore reste 50 ;
3. le Metascore prend la valeur de RAWG. Le titre n'est jamais modifié.

### R05-4 Complément IGDB et renouvellement du jeton

1. Saisir le Client ID et le Client Secret IGDB, « Tester ».
2. Sur le jeu de R05-3, lancer le complément IGDB et choisir le bon résultat.
3. Fermer NextGame, ouvrir `%APPDATA%\com.nextgame.app\settings.json`, changer la date
   `expiresAt` du jeton en une date passée, enregistrer, relancer et refaire l'étape 2.

Attendu : 1. accès valide ; 2. l'identifiant IGDB est rempli, rien de ce que RAWG a rempli ne
change ; 3. la recherche marche, et `expiresAt` porte une nouvelle date (environ 60 jours plus
tard). `settings.json` contient les clés en clair, comme l'annonce la page Paramètres.

## Phase 06 — Fondations UI

Les pages sont encore vides : leur contenu arrive en phases 07 et 08. L'affichage d'une erreur
de use case dans un toast est couvert par un test automatique (`AppRoot.spec.ts`) ; il se
constate en vrai dans les scénarios des phases 07 et 08.

### R06-1 Ouverture et navigation entre les trois pages

1. Lancer NextGame (application installée).

Attendu : la fenêtre s'ouvre ; « Opening your library… » s'affiche au plus un instant, puis la
page « Lists » avec la barre de navigation **Lists**, **Ranking**, **Settings** ; « Lists »
est mis en évidence. Aucun toast. Dans la console (F12), aucune erreur, et
`window.__nextgame` vaut `undefined` (réservé au développement).

2. Cliquer sur « Ranking », puis « Settings », puis « Lists ».

Attendu : chaque clic affiche la page demandée (titre et courte introduction), sans
rechargement de la fenêtre ; le lien de la page affichée est le seul mis en évidence.

### R06-2 Bibliothèque impossible à ouvrir [dev]

1. Dans `src/infrastructure/database/connection.ts`, remplacer la valeur de `DB_URL` par
   `'sqlite:dossier-absent/nextgame.db'`.
2. Lancer `npm run tauri dev`.

Attendu : à la place de l'application, le message « NextGame could not open its library. »,
ce qu'il faut faire, et sous « Details » la cause donnée par SQLite ; pas de barre de
navigation. La console (F12) contient `[NextGame] Startup failed: …`, en anglais.

Ensuite : remettre `DB_URL`.

### R06-3 Page ouverte dans un navigateur

1. Lancer `npm run dev` et ouvrir <http://localhost:5173> dans un navigateur.

Attendu : le message « NextGame runs inside its desktop window… » et l'indication de lancer
`npm run tauri dev` ; aucune erreur rouge dans la console du navigateur.

## Phase 07 — Vues principales

À compléter par la phase 07.

## Phase 08 — Paramètres

À compléter par la phase 08.
