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
recherche et l'application des métadonnées passent par « Add a game » et par la fiche d'un jeu
(phase 07, libellés alignés sur l'interface). Il faut
une clé RAWG (https://rawg.io/apidocs) et une application Twitch (https://dev.twitch.tv/console).

### R05-1 Recherche RAWG réelle, sans blocage CORS

1. Saisir la clé RAWG, puis « Tester ».
2. Page « Lists », « Add a game », taper « Hollow Knight », puis « Search RAWG ».

Attendu : le test affiche que la clé est valide ; la recherche aboutit en quelques secondes,
sans erreur CORS ni « url not allowed » dans la console (F12). « Hollow Knight » est le seul
résultat de ce titre : il est retenu sans fenêtre de choix, et la fiche « New game » s'ouvre
remplie (titre, Metascore, URL de la jaquette, date, RAWG id). Fermer par « Cancel ».

3. Rechercher de même « Doom », puis « witcher 3 ».

Attendu : une fenêtre « Choose the game on RAWG » liste les candidats (titre, date, jaquette,
plateformes) ; rien n'est appliqué avant qu'on en choisisse un. « Doom » a plusieurs jeux de ce titre, « witcher 3 »
aucun jeu de ce titre exact.

### R05-2 Clé absente, clé invalide, pas de réseau

1. Effacer la clé RAWG, enregistrer, lancer une recherche.
2. Saisir une clé fausse, « Tester ».
3. Remettre la bonne clé, couper le réseau (mode avion), « Tester ».

Attendu : 1. un message demande de saisir une clé RAWG dans Paramètres ; 2. « clé invalide » ;
3. « pas de réseau », distinct du cas 2. Dans les trois cas, la console (F12) ne contient
jamais la clé.

### R05-3 Application d'un candidat : seuls les champs vides

1. « Add a game », « Hollow Knight », « Enter by hand » ; choisir une plateforme, un Metascore
   de 50, pas de jaquette ; « Save ».
2. Ouvrir sa fiche, « Search RAWG » (« Hollow Knight » est retenu sans fenêtre de choix). La
   fenêtre de revue montre, champ par champ, la valeur actuelle et la valeur proposée.
   « Apply » sans rien cocher.
3. Recommencer en cochant « Replace » sur la ligne « Metascore ».

Attendu : 2. la ligne Metascore propose « Replace », les champs vides disent « Filled » ;
après « Apply », la jaquette, la date et le RAWG id sont remplis, le Metascore reste 50 ;
3. le Metascore prend la valeur de RAWG. Le titre n'est jamais modifié.

### R05-4 Complément IGDB et renouvellement du jeton

1. Saisir le Client ID et le Client Secret IGDB, « Tester ».
2. Dans la fiche du jeu de R05-3, « Complete from IGDB », choisir le bon résultat, puis
   « Apply ».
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

Ces scénarios partent du fichier `recette-20-jeux.json` de ce dossier : 20 jeux, les listes
initiales, la plateforme « Xbox » et le genre « Zombies » archivés mais encore utilisés. Les
Metascores et durées y sont des valeurs de test.

### R07-0 Préparation

1. Mettre les données réelles à l'abri (voir « Avant de commencer »).
2. Importer `recette-20-jeux.json` (page « Settings », section des données, phase 08).

Attendu : « Lists » montre 8 jeux dans **Owned** et 8 dans **Wish list** ; sous Owned,
« Finished and abandoned (3) », sous Wish list « Finished and abandoned (1) ».

Classement attendu (page « Ranking ») : 1 Hades, 2 Celeste, 3 Hollow Knight: Silksong,
4 Disco Elysium, 5 Divinity: Original Sin 2, 6 Baldur's Gate 3, 7 Satisfactory, 8 Return of
the Obra Dinn, 9 Outer Wilds, 10 Halo Infinite, 11 It Takes Two, 12 Factorio, 13 Dead Cells,
14 Planet Zoo, 15 Left 4 Dead 2, 16 Starfield.

### R07-1 Les deux listes

Attendu sur « Lists » :
- chaque carte montre le rang, une jaquette (ici l'initiale du titre : les jeux de test n'en
  ont pas), le titre, la plateforme, le statut, le Metascore coloré et la durée Main + Extra
  (« Hades » : `40 h`) ;
- « Halo Infinite » affiche la plateforme « Xbox », bien qu'archivée ;
- un clic sur une carte ouvre sa fiche ; un clic sur « Finished and abandoned (3) » déplie
  Portal 2, The Witcher 3 et Anthem, sans rang ;
- « Data from RAWG », en bas de page, ouvre https://rawg.io/ dans le navigateur.

### R07-2 Glisser-déposer

1. Dans **Owned**, glisser « It Takes Two » (8ᵉ) tout en haut.
2. Essayer de glisser une carte de **Owned** dans **Wish list**.
3. Aller sur « Ranking ».
4. Fermer NextGame, le relancer.

Attendu : 1. la carte se place en tête, les rangs affichés vont de 1 à 8 sans trou ; noter si
la carte revient un instant à sa place avant de se placer (risque connu, voir le LOG de la
phase 07) ; 2. impossible : la carte reste dans sa liste ; 3. « It Takes Two » est 1ᵉʳ,
« Hades » 2ᵉ ; 4. l'ordre est le même qu'avant la fermeture.

### R07-3 Jeu terminé

1. Ouvrir « Celeste », passer « Status » à « Finished ».
2. Saisir « Rating » 9 et « Time played » 7.5, puis « Save ».
3. Page « Ranking », cocher « Show finished ».
4. Rouvrir « Celeste », repasser le statut à « To do », « Save ».

Attendu : 1. la section « Your verdict » (note, temps passé) monte en tête de la fiche ;
2. Celeste quitte les jeux classés de **Owned** pour « Finished and abandoned (4) », les rangs
suivants remontent ; 3. Celeste n'est pas dans le classement ; la case affiche une section
« Finished and abandoned » sans position, avec Celeste et les autres terminés ; les positions
du classement n'ont pas bougé ; 4. Celeste revient **à la fin** de **Owned**.

### R07-4 Filtres

Sur « Ranking » (données de R07-0, sans les changements de R07-2 et R07-3 : réimporter au
besoin). Un filtre à la fois, puis « Clear filters ». La colonne « In view » n'apparaît qu'avec
un filtre actif ; on note « position globale / position dans la vue ».

| Filtre | Attendu |
|---|---|
| Source : Steam | Hades 1/1, Divinity: Original Sin 2 5/2, Return of the Obra Dinn 8/3 |
| Source : No source | Silksong 3/1, Baldur's Gate 3 6/2, Outer Wilds 9/3, Halo Infinite 10/4, Factorio 12/5, Dead Cells 13/6, Planet Zoo 14/7, Left 4 Dead 2 15/8, Starfield 16/9 |
| Status : Maybe later | Return of the Obra Dinn 8/1, Starfield 16/2 |
| Release : Early Access | Satisfactory 7/1 |
| Release : Demo available | Planet Zoo 14/1 |
| Platform : Switch | Celeste 2/1, Silksong 3/2, Dead Cells 13/3 |
| Platform : Xbox (archived) | Halo Infinite 10/1 |
| Metascore from 90 | Hades 1/1, Celeste 2/2, Disco Elysium 4/3, Divinity 5/4, Baldur's Gate 3 6/5, Factorio 12/6 |
| Metascore to 85 | Outer Wilds 9/1, Planet Zoo 14/2, Starfield 16/3 (les jeux sans Metascore sont exclus) |
| Game modes : Co-op | Divinity 5/1, Baldur's Gate 3 6/2, Satisfactory 7/3, It Takes Two 11/4, Factorio 12/5, Left 4 Dead 2 15/6 |
| Genres : Gestion | Satisfactory 7/1, Factorio 12/2, Planet Zoo 14/3 |
| Genres : Zombies (archived) | Left 4 Dead 2 15/1 |
| Search in titles : « DI » | Disco Elysium 4/1, Divinity 5/2, Return of the Obra Dinn 8/3 |
| Platform PC + Genres RPG + Metascore from 90 | Disco Elysium 4/1, Divinity 5/2, Baldur's Gate 3 6/3 |
| Source Steam + « Show finished » | les trois jeux classés ci-dessus, et Portal 2 dans la section des terminés |

Attendu aussi : le filtre Source ne propose pas « Origin » ni aucune autre source archivée ;
une combinaison sans résultat affiche « No game matches these filters ».

### R07-5 Ajout d'un jeu

1. « Add a game », « Doom », « Search RAWG » ; choisir le DOOM de 2016.
2. Dans la fiche « New game », laisser la plateforme vide.
3. Choisir « PC », « Save ».
4. « Add a game », « Jeu de test », « Enter by hand » ; « List » : « Wish list ».

Attendu : 1. la fenêtre de choix liste plusieurs DOOM ; la fiche s'ouvre remplie avec celui
choisi (date 2016) ; 2. « Save » est grisé, « Fill in the title and the platform to save. » ;
3. DOOM apparaît à la fin de **Owned**, un message confirme l'ajout ; 4. le champ « Source »
est grisé (« Only an owned game has a source. »).

### R07-6 Fiche et métadonnées

1. Ouvrir « Hades », changer « Notes » sans enregistrer.
2. « Cancel », rouvrir « Hades ».
3. Changer « Main + Extra » en 41.5, « Save ».

Attendu : 1. « Search RAWG » et « Complete from IGDB » sont grisés, avec « Save your changes
first… » ; 2. la note n'a pas été gardée ; 3. la carte affiche `41.5 h`, et toujours
`41.5 h` après un redémarrage.

### R07-7 Valeurs archivées

1. Ouvrir « Halo Infinite ».
2. Ouvrir « Hades ».
3. Ouvrir « Left 4 Dead 2 ».

Attendu : 1. « Platform » vaut « Xbox (archived) » ; 2. la liste « Platform » ne propose pas
Xbox ; la liste des genres ne propose pas Zombies ; 3. « Zombies (archived) » est coché dans
les genres.

### R07-8 Suppression

1. Ouvrir « Starfield », « Delete », puis « Cancel ».
2. « Delete », puis confirmer.

Attendu : 1. le jeu est toujours là, la fiche reste ouverte ; 2. la fiche se ferme,
« Starfield » disparaît de **Wish list**, un message confirme la suppression.

Ensuite : remettre les données réelles (voir « Avant de commencer »).

## Phase 08 — Paramètres

À compléter par la phase 08.
