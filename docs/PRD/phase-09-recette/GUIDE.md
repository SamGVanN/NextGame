# Guide de recette — NextGame

Joué par le propriétaire du projet en phase 09, sur l'application installée sauf mention
contraire. Pour chaque scénario, noter dans le `LOG.md` de la phase 09 : conforme, ou
l'anomalie constatée (ce qui a été fait, ce qui était attendu, ce qui s'est passé).

La phase 10 ajoute sa section à la fin, jouée en phase 10 (résultats dans son `LOG.md`), et
révise les scénarios des phases 05 et 07 qu'elle change (mention « révisé en phase 10 »).

## Avant de commencer

- **Mettre les données réelles à l'abri** : fermer NextGame et copier le dossier
  `%APPDATA%\com.nextgame.app` en entier. Le remettre en place à la fin si un scénario l'a
  modifié sans le prévoir.
- Chemins utiles (Windows) : base `%APPDATA%\com.nextgame.app\nextgame.db`, sauvegardes
  `%APPDATA%\com.nextgame.app\backups\`.
- Les scénarios marqués **[dev]** se jouent dans `npm run tauri dev` avec une modification
  temporaire du code, jamais commitée.
- **Console (F12)** : l'application installée n'a pas d'outils de développement (Tauri les
  retire de la version de production). Les vérifications « dans la console (F12) » se font avec
  la **version de débogage** : `src-tauri\target\debug\nextgame.exe`, construite par
  `npm run tauri build -- --debug` et lancée directement, sans l'installer. Elle embarque la même
  interface que l'application installée (sans serveur Vite) et partage ses données ; fermer
  l'application installée avant de la lancer. Le reste du scénario se joue sur l'application
  installée.
- L'interface de la V1 est en anglais (décision du 2026-12-13, traduction après la V1). Les
  libellés entre guillemets sont ceux de l'interface ; les phases 07 et 08 ont aligné sur eux
  les scénarios écrits avant cette décision (R04, R05). Les titres des sections du guide
  restent en français : « Paramètres » = Settings, « Listes » = Lists, « Classement » = Ranking.

## Phase 04 — Sauvegardes

Ces scénarios passent par la page « Settings », section « Data » (phase 08, libellés alignés
sur l'interface).

### R04-1 Premier lancement

1. Renommer le dossier `%APPDATA%\com.nextgame.app` (pour simuler une installation neuve).
2. Lancer NextGame.

Attendu : la fenêtre s'ouvre ; `nextgame.db` est créée ; le dossier `backups\` ne contient
aucune copie `pre-migration_…`. Remettre ensuite le dossier d'origine.

### R04-2 Export vers un dossier quelconque

1. « Export… », et choisir un dossier hors de `%APPDATA%` (par exemple le Bureau).

Attendu : la boîte de dialogue native de Windows s'ouvre, filtrée sur « NextGame backup »
(`.json`), et propose `nextgame-export-<date du jour>.json` ; après « Enregistrer », un message
« Library exported to <chemin> » s'affiche. Le fichier commence par
`"format": "nextgame-backup"`, contient les trois listes (entrées archivées comprises) et tous
les jeux, et aucune clé d'API.

### R04-3 Import d'un export

1. Modifier un jeu, puis « Import… ».
2. Lire l'avertissement, puis « Choose the file » et choisir le fichier de R04-2.

Attendu : 1. une fenêtre « Import a backup? » dit « All your current data will be replaced.
An automatic backup will be made first. » ; « Cancel » la ferme sans rien ouvrir. 2. un
message « Library replaced. Your previous data is in the automatic backup
auto_<date>.json. » ; la modification a disparu (les données sont celles de l'export), sur
« Lists » comme sur « Ranking », sans redémarrer ; une ligne est apparue en tête de
« Automatic backups », avec la date, le bon nombre de jeux et la taille.

### R04-4 Import d'un fichier invalide

1. Copier le fichier de R04-2, le casser (supprimer une accolade), et l'importer.
2. Recommencer avec un fichier où `"version": 1` devient `"version": 2`.

Attendu : chaque import est refusé par un message « This file cannot be imported. Nothing was
changed. », qui dit quoi faire ; « Details » donne le problème (JSON invalide, puis fichier
d'une version plus récente de NextGame) ; aucune donnée ne change ; aucune nouvelle ligne dans
« Automatic backups ».

### R04-5 Restauration d'une sauvegarde automatique

1. Dans « Automatic backups », « Restore » sur la ligne créée en R04-3.
2. Confirmer par « Restore » dans la fenêtre « Restore this backup? ».

Attendu : 1. la fenêtre rappelle la date de la sauvegarde et annonce qu'une sauvegarde
automatique sera faite avant ; 2. les données d'avant l'import reviennent (la modification de
R04-3), un message nomme la nouvelle sauvegarde automatique, et elle apparaît en tête de la
liste.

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

Les clés se saisissent dans la page « Settings », section « Access to the APIs » (phase 08,
libellés alignés sur l'interface) ; la recherche et l'application des métadonnées passent par « Add a game » et par la fiche d'un jeu
(phase 07, libellés alignés sur l'interface). Il faut
une clé RAWG (https://rawg.io/apidocs) et une application Twitch (https://dev.twitch.tv/console).

### R05-1 Recherche RAWG réelle, sans blocage CORS

Les étapes se jouent sur l'application installée, puis la vérification de la console sur la
version de débogage (voir « Avant de commencer ») ; de même pour R05-2.

1. Saisir la clé RAWG, « Save », puis « Test RAWG ».
2. Page « Lists », « Add a game », taper « Hollow Knight », puis « Search RAWG ».

Attendu : sous le bouton, « RAWG accepted the keys. » ; la recherche aboutit en quelques secondes,
sans erreur CORS ni « url not allowed » dans la console (F12). « Hollow Knight » est le seul
résultat de ce titre : il est retenu sans fenêtre de choix, et la fiche « New game » s'ouvre
remplie (titre, Metascore, URL de la bannière, date, RAWG id). La bannière s'affiche en haut de
la fiche, sur toute sa largeur ; la jaquette posée dessus montre l'initiale, car RAWG n'a pas
d'image en portrait (révisé en phase 10). Fermer par « Cancel ».

3. Rechercher de même « Doom », puis « witcher 3 ».

Attendu : une fenêtre « Choose the game on RAWG » liste les candidats (titre, date, image,
plateformes) ; rien n'est appliqué avant qu'on en choisisse un. « Doom » a plusieurs jeux de ce titre, « witcher 3 »
aucun jeu de ce titre exact.

### R05-2 Clé absente, clé invalide, pas de réseau

1. Effacer la clé RAWG, « Save », puis « Test RAWG » ; lancer aussi une recherche (« Add a
   game », « Search RAWG »).
2. Saisir une clé fausse, « Save », « Test RAWG ».
3. Remettre la bonne clé, « Save », couper le réseau (mode avion), « Test RAWG ».

Attendu : 1. le test affiche « RAWG is not set up: enter its keys, save, then test. » ; la
recherche affiche « RAWG is not set up. » et demande de saisir les clés dans Settings ;
2. « RAWG refused the keys: check them, save, then test again. » ; 3. « RAWG could not be
reached: check your internet connection, then test again. », distinct du cas 2. Dans les trois cas, la console (F12) ne contient
jamais la clé.

### R05-3 Application d'un candidat : seuls les champs vides

1. « Add a game », « Hollow Knight », « Enter by hand » ; choisir une plateforme, un Metascore
   de 50, pas d'image ; « Save ».
2. Ouvrir sa fiche, « Search RAWG » (« Hollow Knight » est retenu sans fenêtre de choix). La
   fenêtre de revue montre, champ par champ, la valeur actuelle et la valeur proposée.
   « Apply » sans rien cocher.
3. Recommencer en cochant « Replace » sur la ligne « Metascore ».

Attendu : 2. la ligne Metascore propose « Replace », les champs vides disent « Filled » ;
après « Apply », la bannière, la date et le RAWG id sont remplis, le Metascore reste 50 ;
3. le Metascore prend la valeur de RAWG. Le titre n'est jamais modifié.

### R05-4 Complément IGDB et renouvellement du jeton

1. Saisir le Client ID et le Client Secret IGDB, « Save », puis « Test IGDB ».
2. Dans la fiche du jeu de R05-3, « Complete from IGDB », choisir le bon résultat, puis
   « Apply ».
3. Fermer NextGame, ouvrir `%APPDATA%\com.nextgame.app\settings.json`, changer la date
   `expiresAt` du jeton en une date passée, enregistrer, relancer et refaire l'étape 2.

Attendu : 1. « IGDB accepted the keys. » ; 2. l'identifiant IGDB et la jaquette sont remplis
(révisé en phase 10 : la jaquette vient d'IGDB), rien de ce que RAWG a rempli ne change, la
bannière comprise ; 3. la recherche marche, et `expiresAt` porte une nouvelle date (environ 60 jours plus
tard). `settings.json` contient les clés en clair, comme l'annonce la page Settings.

## Phase 06 — Fondations UI

Ces scénarios vérifient le démarrage et la navigation ; le contenu des pages est vérifié par
les scénarios des phases 07 et 08. L'affichage d'une erreur de use case dans un toast est
couvert par un test automatique (`AppRoot.spec.ts`) ; il se constate en vrai dans les scénarios
des phases 07 et 08.

### R06-1 Ouverture et navigation entre les trois pages

1. Lancer NextGame (application installée).

Attendu : la fenêtre s'ouvre ; « Opening your library… » s'affiche au plus un instant, puis la
page « Lists » avec la barre de navigation **Lists**, **Ranking**, **Settings** ; « Lists »
est mis en évidence. Aucun toast. Dans la console (F12, version de débogage : voir « Avant de
commencer »), aucune erreur, et `window.__nextgame` vaut `undefined` (réservé au
développement).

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
2. Importer `recette-20-jeux.json` : page « Settings », section « Data », « Import… », puis
   « Choose the file » (voir R04-3).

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
- « Halo Infinite » affiche la plateforme « Xbox », bien qu'archivée, et la marque « No source »
  (possédé, sans source) ; aucune autre carte n'a de marque (révisé en phase 10) ;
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

Attendu aussi : le filtre Source propose « No source » et les dix sources du fichier (aucune
n'est archivée) ; le filtre Platform propose « No platform » (révisé en phase 10), puis
« Xbox (archived) », encore utilisée par Halo Infinite ; une combinaison sans résultat affiche « No game matches these filters ».

### R07-5 Ajout d'un jeu

1. « Add a game », « Doom », « Search RAWG » ; choisir le DOOM de 2016.
2. Dans la fiche « New game », laisser la plateforme vide.
3. Choisir « PC », « Save ».
4. « Add a game », « Jeu de test », « Enter by hand » ; « List » : « Wish list ».

Attendu : 1. la fenêtre de choix liste plusieurs DOOM ; la fiche s'ouvre remplie avec celui
choisi (date 2016) ; 2. « Save » reste actif : la plateforme est facultative ; « Platform »
est encadré, avec « Not set yet » (révisé en phase 10, voir R10-3) ;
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

### R07-9 « Got it » : un jeu de la wish list passe dans Owned

Ajouté en phase 09 (changement de périmètre). Données de R07-0, réimportées au besoin.

1. Sur « Lists », vérifier les cartes de **Owned**, puis cliquer « Got it » sur « Outer Wilds »
   (3ᵉ de **Wish list**), puis « No source yet » dans le menu (révisé en phase 10 : le menu des
   sources est vérifié par R10-5).
2. Ouvrir « Outer Wilds ».
3. Déplier « Finished and abandoned (1) » sous **Wish list**, « Got it » sur « Cyberpunk 2077 »,
   puis « No source yet ».
4. Ouvrir « Baldur's Gate 3 », « List » : « Owned », « Save ».
5. Fermer NextGame, le relancer.

Attendu : 1. aucune carte de **Owned** n'a « Got it » ; le clic n'ouvre pas la fiche ;
« Outer Wilds » est 1ᵉʳ de **Owned** (rangs 1 à 9 sans trou, « Hades » 2ᵉ) ; **Wish list**
garde 7 jeux classés, numérotés 1 à 7 ; le message « Outer Wilds moved to the top of Owned.
Open it to set its source. » ; 2. « Source » est vide et modifiable ; 3. « Cyberpunk 2077
moved to Owned. Open it to set its source. » ; il passe dans « Finished and abandoned (4) »
sous **Owned**, sans rang ; **Wish list** n'a plus de section repliée ; 4. « Baldur's Gate 3 »
devient 1ᵉʳ de **Owned**, comme avec « Got it » ; 5. l'ordre est le même qu'avant la
fermeture.

### R07-10 Podium

Ajouté en phase 09 (changement de périmètre). Données de R07-0, réimportées au besoin.

1. Page « Ranking ».
2. Filtre « Source » : « Steam ».
3. « Clear filters », puis page « Lists » : glisser « It Takes Two » en tête de **Owned** ;
   revenir sur « Ranking ».
4. Cliquer sur la marche du 2ᵉ.
5. Fermer la fiche ; dans « Search in titles », taper « hades ».

Attendu : 1. au-dessus des filtres, un podium : « Hades » au centre, plus haut, marqué « 1st » ;
« Celeste » à gauche (« 2nd ») ; « Hollow Knight: Silksong » à droite (« 3rd ») ; chacun avec son
image (ici l'initiale), sa plateforme et son Metascore ; 2. le podium devient « Hades »,
« Divinity: Original Sin 2 » (« #5 overall ») et « Return of the Obra Dinn » (« #8 overall ») ;
3. « It Takes Two » est sur la 1ʳᵉ marche, « Hades » sur la 2ᵉ ; 4. la fiche du jeu s'ouvre ;
5. « Hades » reste au centre, sur la 1ʳᵉ marche ; les 2ᵉ et 3ᵉ places disent « N/A ».

Ensuite : remettre les données réelles (voir « Avant de commencer »).

## Phase 08 — Paramètres

Les listes de valeurs ont leur propre page, « Platforms, sources & genres », ouverte par le bouton
du même nom de la page « Lists » (changement de périmètre de la phase 09) ; la page
« Settings » garde les sections « Access to the APIs », « Data » et « About ». Les scénarios de
sauvegarde (export, import, restauration) sont R04-2 à R04-5 ;
ceux du test des API sont R05-1, R05-2 et R05-4. Ces scénarios partent de
`recette-20-jeux.json`, importé comme en R07-0.

### R08-0 Page des listes de valeurs

1. Page « Lists », « Platforms, sources & genres ».
2. « ← Back to Lists ».
3. Ouvrir « Settings ».

Attendu : 1. la page « Platforms, sources & genres » montre les trois listes (Platforms,
Sources, Genres) ; « Lists » reste mis en évidence dans la navigation ; 2. retour sur
« Lists » ; 3. seules les sections « Access to the APIs », « Data » et « About » s'affichent.

### R08-1 Ajouter, renommer, archiver une valeur

Sur la page « Platforms, sources & genres » (R08-0).

1. Section « Platforms » : taper « Steam Deck » dans « New value in Platforms », « Add ».
2. « Rename » sur « Steam Deck », taper « Steam Deck OLED », « Save ».
3. Sans redémarrer, page « Lists » : ouvrir « Hades » ; page « Ranking » : déplier le filtre
   « Platform ».
4. Ouvrir la fiche de « Hades », choisir « Steam Deck OLED », « Save ».
5. Retour sur « Platforms, sources & genres », « Archive » sur « Steam Deck OLED ».
6. Ouvrir « Celeste », puis « Hades » ; déplier le filtre « Platform ».

Attendu : 1. « Steam Deck » apparaît à la fin des plateformes, un message confirme l'ajout,
le champ se vide ; 2. le nom change, un message le confirme ; 3. la fiche et le filtre
proposent « Steam Deck OLED » ; 4. la carte de Hades affiche « Steam Deck OLED » ; 5. la
valeur passe dans « Archived platforms (2) », avec Xbox ; un message dit que les jeux qui
l'utilisent la gardent ; 6. Celeste ne la propose plus ; Hades affiche « Steam Deck OLED
(archived) » ; le filtre la propose, marquée « archived ».

### R08-2 Désarchiver

1. Sur « Platforms, sources & genres », déplier « Archived platforms (2) », « Unarchive » sur « Steam Deck OLED ».

Attendu : elle revient à la fin des plateformes actives, et la fiche de Celeste la propose de
nouveau. Ensuite, remettre Hades sur « PC ».

### R08-3 Nom refusé

1. Sur « Platforms, sources & genres », section « Genres » : taper « rpg » dans « New value in Genres », « Add ».
2. Taper « zombies », « Add ».
3. Vider le champ.

Attendu : 1. et 2. un message « This name cannot be used. » dit d'entrer un nom qu'aucune
autre valeur de la liste n'a, archivées comprises ; « Details » nomme le doublon ; rien n'est
ajouté. 3. « Add » est grisé.

### R08-4 Réordonner

1. Sur « Platforms, sources & genres », section « Platforms », glisser « PlayStation » tout en haut.
2. Essayer de glisser une plateforme dans la liste des genres.
3. Page « Lists », ouvrir un jeu ; fermer NextGame, le relancer, rouvrir le jeu.

Attendu : 1. la liste devient PlayStation, PC, Switch, Steam Deck OLED (Xbox, archivée,
reste à part) ; 2. impossible ; 3. la liste « Platform » de la fiche suit le nouvel ordre, avant comme après le
redémarrage. Noter si la valeur glissée revient un instant à sa place avant de se placer (même
risque que R07-2).

### R08-5 Aucune suppression

1. Sur « Platforms, sources & genres », parcourir les trois listes, valeurs actives et archivées, et le menu du clic droit.

Attendu : aucune action ne supprime une valeur ; seules « Rename », « Archive »,
« Unarchive », « Add » et le glisser-déposer existent.

### R08-6 Accès aux API

1. Section « Access to the APIs » : lire la mention de stockage.
2. Cliquer « Get a free RAWG key », puis « Open the Twitch developer console ».
3. Modifier la clé RAWG sans enregistrer.
4. « Save ».

Attendu : 1. la mention dit que les clés sont stockées en clair dans le fichier
`settings.json` du dossier affiché, qui est bien `%APPDATA%\com.nextgame.app` ; 2. le
navigateur ouvre https://rawg.io/apidocs, puis https://dev.twitch.tv/console ; 3. « Test
RAWG » et « Test IGDB » sont grisés, avec « Save your changes first: the test uses the saved
keys. » ; 4. un message « Access keys saved. », les boutons « Test » redeviennent actifs, et le
résultat d'un test précédent disparaît. Remettre ensuite la bonne clé.

### R08-7 Fichier de paramètres abîmé

1. Fermer NextGame. Copier `%APPDATA%\com.nextgame.app\settings.json` à l'abri, puis y
   remplacer la valeur de `rawgApiKey` par le nombre `12` (sans guillemets).
2. Relancer NextGame, ouvrir « Settings ».
3. Saisir de nouveau les clés, « Save », puis « Test RAWG ».

Attendu : 2. un message « Your settings file is damaged: the access keys could not be read. »
dit de saisir de nouveau les clés et d'enregistrer ; « Details » donne la cause ; les champs
sont vides ; 3. le message de confirmation, puis « RAWG accepted the keys. ». Remettre ensuite
la copie de `settings.json` si besoin.

### R08-8 Dialogues annulés

1. « Export… », puis « Annuler » dans la boîte de dialogue.
2. « Import… », « Choose the file », puis « Annuler ».

Attendu : rien ne se passe, aucun message ; aucune nouvelle ligne dans « Automatic backups ».

### R08-9 Sauvegarde automatique illisible

1. NextGame fermé, créer dans `%APPDATA%\com.nextgame.app\backups` un fichier texte
   `auto_2020-01-01T00-00-00.json` contenant `pas du JSON`.
2. Relancer, ouvrir « Settings ».

Attendu : la ligne du 2020-01-01 est en bas de « Automatic backups », avec « Cannot be
restored: » suivi de la raison, une taille de quelques octets, et « Restore » grisé. Supprimer
ensuite le fichier.

### R08-10 À propos

Attendu : la section « About » affiche la version de `tauri.conf.json` (« Version 0.1.0 » en
phase 09, « Version 0.2.0 » depuis la phase 10 ; révisé en phase 10) ;
« Data from RAWG » ouvre https://rawg.io/ dans le navigateur.

Ensuite : remettre les données réelles (voir « Avant de commencer »).

## Phase 10 — Bannière, jaquette et champs à compléter

Joués en phase 10, sur l'application installée **après la fusion des migrations** (voir le
[PRD de la phase 10](../phase-10-banner-and-fields/PRD.md#migrations--développement-puis-livraison)).
La nouvelle version ne peut pas ouvrir la base actuelle : R10-0 se fait **avant** de
l'installer, et R10-7 remet les vraies données à la fin. Les autres scénarios partent de
`recette-20-jeux.json`, un fichier de version 1 : son import vérifie aussi la conversion.

### R10-0 Préparation, avant d'installer la nouvelle version

1. Dans la version installée (0.1.0), page « Settings », « Export… » : enregistrer
   `nextgame-avant-phase-10.json` hors du dossier de l'application. Noter le nombre de jeux de
   chaque liste (« Lists ») et quelques genres d'un jeu.
2. Fermer NextGame. Copier `%APPDATA%\com.nextgame.app` en entier à l'abri (ses empreintes
   sont notées dans le `LOG.md`).
3. Déplacer `nextgame.db`, `nextgame.db-shm` et `nextgame.db-wal` hors de
   `%APPDATA%\com.nextgame.app` (sans les supprimer).
4. Installer la nouvelle version (`-setup.exe`), la lancer.
5. Importer `recette-20-jeux.json` (page « Settings », « Import… »).

Attendu : 4. NextGame s'ouvre sur des listes vides (bibliothèque neuve) ; 5. les données de
R07-0. Si l'étape 3 est oubliée, NextGame ne s'ouvre pas (« NextGame could not open its
library. ») : fermer, faire l'étape 3, relancer.

### R10-1 Bannière de RAWG

1. « Add a game », « Hollow Knight », « Search RAWG ».
2. Choisir « PC », « Save ». Regarder sa carte dans **Owned**, puis le podium (« Ranking »).

Attendu : 1. la fiche montre la bannière de RAWG en haut, sur toute la largeur ; la jaquette
posée dessus, en bas à gauche, montre l'initiale « H » ; « Banner URL (landscape) » est rempli,
« Cover URL (portrait) » vide ; 2. la carte montre la bannière, recadrée ; sur le podium,
« Hollow Knight » n'y figure que s'il est dans les trois premiers (sinon, rien à vérifier ici).

### R10-2 Jaquette et bannière d'IGDB

1. Ouvrir « Hollow Knight », « Complete from IGDB », choisir le bon résultat.
2. « Apply » sans rien cocher.
3. Recommencer, en cochant « Replace » sur « Banner URL (landscape) ».
4. Page « Ranking » : glisser « Hollow Knight » en tête du classement s'il n'y est pas.

Attendu : 1. la revue montre « Cover URL (portrait) » à remplir (« Filled ») et « Banner URL
(landscape) » avec « Replace », non coché ; 2. la jaquette d'IGDB, en portrait, apparaît posée
sur la bannière, qui ne change pas ; la carte montre maintenant la jaquette ; 3. la bannière
devient une image d'IGDB (un artwork, ou à défaut une capture d'écran) ; 4. le podium montre la
jaquette, dans un cadre en portrait.

### R10-3 Plateforme facultative

1. « Add a game », « Jeu sans plateforme », « Enter by hand », « List » : « Wish list ».
   « Save » sans choisir de plateforme.
2. Page « Ranking », filtre « Platform » : « No platform ».
3. Ouvrir « Jeu sans plateforme », choisir « PC », « Save ».

Attendu : 1. « Platform » est encadré, avec « Not set yet » ; « Save » est actif ; le jeu
arrive en fin de **Wish list**, sa carte porte la marque « No platform » ; 2. seul « Jeu sans
plateforme » reste ; 3. « Not set yet » disparaît dès le choix ; la marque disparaît de la
carte.

### R10-4 Source manquante

1. Ouvrir « Halo Infinite » (possédé, sans source), puis « Outer Wilds » (wish list).
2. Dans « Halo Infinite », choisir la source « GOG », « Save ».

Attendu : 1. « Halo Infinite » : « Source » est encadré, avec « Not set yet » ; « Outer
Wilds » : « Source » est grisé, sans « Not set yet » ; 2. la marque « No source » disparaît de
la carte de « Halo Infinite ».

### R10-5 « Got it » demande la source

1. « Got it » sur « Outer Wilds » ; appuyer sur Échap.
2. « Got it » sur « Outer Wilds » ; cliquer à côté du menu.
3. « Got it » sur « Outer Wilds », puis « Steam ».
4. « Got it » sur « Factorio », puis « No source yet ».

Attendu : 1. un menu s'ouvre sous le bouton : les sources actives (« Amazon Games » à
« Uplay »), puis « No source yet » ; les flèches haut et bas passent d'une entrée à l'autre ;
Échap ferme le menu, rien ne bouge ; 2. le menu se ferme, rien ne bouge ; 3. « Outer Wilds »
passe en tête de **Owned**, le message « Outer Wilds moved to the top of Owned, from Steam. »,
aucune marque sur sa carte, sa fiche a « Steam » ; 4. « Factorio » passe en tête de **Owned**
avec « Factorio moved to the top of Owned. Open it to set its source. » et la marque « No
source ».

### R10-6 Export et import en version 2

1. « Settings », « Export… » : `recette-phase-10.json`.
2. Importer ce fichier.
3. Fermer NextGame, le relancer.

Attendu : 1. le fichier commence par `"version": 2` ; « Hollow Knight » y a `coverUrl` et
`bannerUrl`, « Jeu sans plateforme » (s'il n'a pas reçu de plateforme) `"platformId": null` ;
2. et 3. les listes, les images et les marques sont les mêmes qu'avant.

### R10-7 Remise en place des vraies données

1. Importer `nextgame-avant-phase-10.json` (R10-0).
2. Comparer avec les notes de R10-0 ; ouvrir quelques jeux qui avaient une image.

Attendu : 1. l'import est accepté (fichier de version 1, converti) ; 2. même nombre de jeux
dans chaque liste, même ordre, mêmes genres ; une image de RAWG est devenue la bannière, une
image d'IGDB est restée la jaquette. Les sauvegardes automatiques créées pendant la recette
restent dans `backups\` ; elles peuvent être supprimées à la main.

## Correctif — issue #6 : jeux en double et recherche dans les listes

Hors phase, branches `fix/duplicate-titles` et `fix/duplicate-external-ids`. Règle :
[Unicité d'un jeu](../../REFERENCE/domain-model.md#unicité-dun-jeu).

### RI6-1 Ajout d'un jeu déjà présent

1. « Lists », « Add a game », taper le titre d'un jeu de la liste de souhaits, écrit en
   minuscules et sans ses accents.
2. Changer le titre pour un jeu absent, « Search RAWG », choisir un résultat dont le titre est
   celui d'un jeu déjà présent (s'il y en a un).
3. Ouvrir un jeu, lui donner le titre d'un autre jeu.
4. Lui redonner son propre titre, écrit en majuscules, et enregistrer.

Attendu : 1. le message « … is already in your lists. Search it on the Lists page to open
it. » nomme le jeu tel qu'il est enregistré ; « Enter by hand » et « Search RAWG » sont
grisés ; 2. la fiche du nouveau jeu dit « … is already in your lists: give this game another
title to save it. » et « Save » est grisé ; 3. même message dans la fiche, « Save » grisé ;
4. enregistré, sans message.

### RI6-2 Recherche dans les listes

1. « Lists », taper une partie d'un titre dans « Search a title », sans accents.
2. Essayer de déplacer une carte.
3. Taper un titre qui n'existe pas.
4. Vider la recherche, déplacer une carte.

Attendu : 1. les deux listes ne gardent que les jeux dont le titre contient la recherche, avec
leur rang habituel ; la partie « Finished and abandoned » s'ouvre si elle a un jeu trouvé ;
2. la carte ne bouge pas, l'aide dit « Clear the search to change the ranks by drag and
drop. » ; 3. « No game of this list matches the search. » dans chaque liste ; 4. toutes les
cartes reviennent, le déplacement fonctionne.

### RI6-3 Même identifiant RAWG ou IGDB

1. Ouvrir un jeu qui a un identifiant RAWG, noter cet identifiant.
2. Ouvrir un autre jeu, taper cet identifiant dans « RAWG id ».
3. Vider le champ, « Search RAWG » sur ce second jeu et appliquer le résultat du premier jeu
   (s'il est proposé).

Attendu : 2. la fiche dit « … is already in your lists with this RAWG id: clear it, or pick
another result, to save this game. » et « Save » est grisé ; 3. l'erreur « … is already in
your lists, with the same RAWG id. » s'affiche avec quoi faire, le jeu n'est pas modifié.

## Changement — « Add a game » vers la liste de souhaits

Hors phase, branche `feature/add-game-to-wishlist-top`. Règle : [Statut et
classement](../../REFERENCE/domain-model.md#statut-et-classement).

### RA-1 Nouveau jeu en tête de la liste de souhaits

1. « Lists », « Add a game », un titre absent, « Enter by hand ».
2. Regarder le champ « List », puis « Save ».
3. Recommencer avec un autre titre, choisir « Owned » dans « List », puis « Save ».

Attendu : 2. « List » vaut « Wish list » ; le jeu apparaît en **première** position de la liste
de souhaits, les autres descendent d'un rang ; 3. le jeu apparaît en **dernière** position des
possédés ; la liste de souhaits ne bouge pas.
