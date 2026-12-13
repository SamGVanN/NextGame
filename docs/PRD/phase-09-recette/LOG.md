# Phase 09 — Journal

## Résumé

Terminée le 2026-12-14. Le guide est relu et complété ; l'installateur et la version de
débogage sont construits ; le propriétaire a joué le guide, session par session (feuille de
route ci-dessous).
Sessions S1 et S2 jouées : conformes, après correction des anomalies A1 et A2 (glisser-déposer)
et A3 (podium). Quatre changements de périmètre demandés pendant la recette et livrés (C1 à C4).
Sessions S3 et S4 jouées aussi : conformes. Toutes sur la version installée : les vérifications
de la console de R05-1, R05-2 et R06-1 ont été faites ensuite sur la version de débogage. S5 jouée :
conforme, après correction de l'anomalie A4 (serveur de développement). Les données d'origine
sont remises en place, empreintes identiques.

## Décisions du plan (validées par le propriétaire, 2026-12-13)

- **D1 Console F12** : l'application installée n'a pas d'outils de développement (fonction
  `devtools` de Tauri absente de la version de production). Les vérifications « dans la
  console » de R05-1, R05-2 et R06-1 se font avec la version de débogage,
  `npm run tauri build -- --debug`, lancée sans installation : même interface de production
  (`vite build`, donc `window.__nextgame` absent), même dossier de données. Le reste se joue sur
  l'application installée. `devtools` n'est pas activé en production.
- **D2 Installateur** : le `-setup.exe` (NSIS), installé pour l'utilisateur, sans droits
  administrateur. Non signé : SmartScreen demande « Informations complémentaires », puis
  « Exécuter quand même ».
- **D3 Ordre de jeu** : la feuille de route ci-dessous regroupe les scénarios pour limiter les
  réimports ; le guide garde son ordre par phase.
- **D4 Résultats** : le propriétaire les donne dans la conversation, par lot ; ils sont notés
  dans le tableau ci-dessous.
- **D5 Anomalies** : tout écart avec l'attendu, y compris les risques connus s'ils se
  produisent (carte qui revient à sa place, R07-2 et R08-4). Correction sur la branche, avec un
  test qui la reproduit quand c'est possible ; installateur reconstruit par lot de corrections ;
  scénarios concernés rejoués. Une amélioration qui n'est pas une anomalie va dans les Suites.

## Préparation

- **Relecture du guide** : les 247 libellés cités entre guillemets ont été comparés à
  `src/presentation/i18n/en.ts` par un script. Ceux qui n'y figurent pas tels quels sont des
  libellés construits (`Test ${provider}`, `Archived ${list} (${count})`, `Version ${version}`…,
  tous vérifiés un par un), des noms de jeux ou de valeurs de test, les boutons natifs de
  Windows (« Enregistrer », « Annuler ») et le filtre de la boîte de dialogue, défini dans
  `TauriFileDialog.ts`. Aucune coquille trouvée.
- Références du guide vérifiées dans le code : `DB_URL` (`connection.ts`), `migrations.rs`,
  les clés `rawgApiKey` et `igdbToken.expiresAt` de `settings.json`, la base `nextgame.db`.
- Guide corrigé : l'introduction de la section Phase 06 disait les pages encore vides ; la
  version de débogage (D1) est décrite dans « Avant de commencer », R05-1, R05-2 et R06-1 y
  renvoient.
- **Données mises à l'abri** : `%APPDATA%\com.nextgame.app` ne contenait que `nextgame.db`
  (64 Ko, du 2026-12-12, sans `settings.json` ni `backups\`). Copié en entier dans
  `%APPDATA%\com.nextgame.app.avant-recette-2026-12-13` ; empreintes SHA-256 identiques :

  | Fichier | SHA-256 |
  |---|---|
  | `nextgame.db` | `FCEF77B9308AEF1540AF2FA579E917ECAC8EBF15C3A9D1C1E16F7D0396598C89` |
  | `nextgame.db-shm` | `FD4C9FDA9CD3F9AE7C962B0DDF37232294D55580E1AA165AA06129B8549389EB` |
  | `nextgame.db-wal` | `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855` (vide) |

## Remise en place des données (2026-12-14)

- La copie `com.nextgame.app.avant-recette-2026-12-13` est intacte : ses trois empreintes sont
  celles de la préparation.
- Ce que la recette a laissé dans `%APPDATA%\com.nextgame.app` (base de test, `backups\` avec
  les sauvegardes automatiques, la copie avant migration et la base de R04-6) est déplacé, sans
  rien supprimer, dans `%APPDATA%\com.nextgame.app.recette-2026-12-14`, avec la copie
  d'avant S5 (`avant-S5\`).
- `nextgame.db`, `-shm` et `-wal` sont recopiés depuis la copie d'origine : empreintes
  identiques à celles de la préparation.
- `settings.json` est gardé, par décision du propriétaire : il contient la clé RAWG saisie
  pendant la recette, pour la version installée. Une copie est aussi dans le dossier mis de
  côté. Les champs IGDB y sont vides (`null`), dans toutes les copies : à ressaisir dans
  Settings pour utiliser IGDB.
- Aucune clé dans le dépôt : la valeur de `settings.json` a été cherchée par un script dans les
  399 fichiers du dossier de travail (suivis, non suivis et ignorés, hors `node_modules` et
  `target`) et dans tout l'historique (`git log --all -S`) : 0 occurrence. La branche n'a
  jamais été poussée.

## Feuille de route

| Session | Où | Scénarios |
|---|---|---|
| S1 Installation | installée (+ débogage pour la console) | installation, R06-1, R04-1 |
| S2 Listes | installée | R07-0, R07-1 à R07-3, réimport, R07-4, R07-6 à R07-8, réimport, R07-9, R07-10 |
| S3 Paramètres et API | installée (+ débogage pour la console de R05-1, R05-2) | réimport, R08-6, R05-1 à R05-4, R07-5, R08-0 à R08-5, R08-7 à R08-10 |
| S4 Sauvegardes | installée | R04-2 à R04-5, R08-8 |
| S5 Développement | `npm run tauri dev`, navigateur | R04-6, R04-7, R06-2, R06-3 |
| Fin | — | remise en place des données d'origine, empreintes comparées |

## Résultats

| Scénario | Session | Résultat | Remarque |
|---|---|---|---|
| Installation | S1 | ✅ Conforme | `-setup.exe` installé dans `%LOCALAPPDATA%\NextGame` |
| R06-1 Ouverture et navigation | S1 | ✅ Conforme | console vérifiée ensuite sur la version de débogage : aucune erreur, `window.__nextgame` vaut `undefined` |
| R04-1 Premier lancement | S1 | ✅ Conforme | dossier d'origine remis en place ensuite |
| R07-0 Préparation | S2 | ✅ Conforme | |
| R07-1 Les deux listes | S2 | ✅ Conforme | |
| R07-2 Glisser-déposer | S2 | ✅ Conforme | après A1 et A2 : les 4 étapes conformes, la carte ne revient plus à sa place au dépôt |
| R07-3 Jeu terminé | S2 | ✅ Conforme | |
| R07-4 Filtres | S2 | ✅ Conforme | |
| R07-6 Fiche et métadonnées | S2 | ✅ Conforme | |
| R07-7 Valeurs archivées | S2 | ✅ Conforme | |
| R07-8 Suppression | S2 | ✅ Conforme | |
| R07-9 « Got it » vers Owned | S2 | ✅ Conforme | ajouté en phase 09 ; la source vide n'est pas signalée dans la fiche : conforme au guide, idée notée dans les Suites |
| R07-10 Podium | S2 | ✅ Conforme | ajouté en phase 09 ; conforme après A3 (avec deux résultats, le 1ᵉʳ n'était pas centré) |
| R08-6 Accès aux API | S3 | ✅ Conforme | |
| R05-1 Recherche RAWG réelle | S3 | ✅ Conforme | console vérifiée ensuite sur la version de débogage : aucun message |
| R05-2 Clé absente, invalide, pas de réseau | S3 | ✅ Conforme | console vérifiée ensuite sur la version de débogage : aucun message, donc jamais la clé |
| R05-3 Application d'un candidat | S3 | ✅ Conforme | |
| R05-4 Complément IGDB, jeton | S3 | ✅ Conforme | |
| R07-5 Ajout d'un jeu | S3 | ✅ Conforme | plateforme obligatoire : conforme au guide, assouplissement demandé et noté dans les Suites |
| R08-0 Page des listes de valeurs | S3 | ✅ Conforme | ajouté en phase 09 |
| R08-1 Ajouter, renommer, archiver | S3 | ✅ Conforme | |
| R08-2 Désarchiver | S3 | ✅ Conforme | |
| R08-3 Nom refusé | S3 | ✅ Conforme | |
| R08-4 Réordonner | S3 | ✅ Conforme | |
| R08-5 Aucune suppression | S3 | ✅ Conforme | |
| R08-7 Fichier de paramètres abîmé | S3 | ✅ Conforme | |
| R08-9 Sauvegarde automatique illisible | S3 | ✅ Conforme | |
| R08-10 À propos | S3 | ✅ Conforme | |
| R04-2 Export | S4 | ✅ Conforme | |
| R04-3 Import d'un export | S4 | ✅ Conforme | |
| R04-4 Import d'un fichier invalide | S4 | ✅ Conforme | |
| R04-5 Restauration | S4 | ✅ Conforme | |
| R08-8 Dialogues annulés | S4 | ✅ Conforme | |
| R04-6 Copie avant migration [dev] | S5 | ✅ Conforme | `pre-migration_2026-12-13T23-43-05_v2.db` : migrations 1 et 2, sans `recette_test` ; la base : migrations 1 à 3, avec `recette_test`, 20 jeux ; aucune copie au deuxième lancement (vérifié avec better-sqlite3). Le deuxième lancement a révélé A4 |
| R04-7 Échec de la copie avant migration [dev] | S5 | ✅ Conforme | `backups` remplacé par un fichier : la boîte de dialogue s'affiche, aucune fenêtre ne s'ouvre, l'application quitte à sa fermeture (plus de processus) ; la base reste en migration 2, sans `recette_test` (vérifié avec better-sqlite3) |
| R06-2 Bibliothèque impossible à ouvrir [dev] | S5 | ✅ Conforme | `DB_URL` vers un dossier absent : le message s'affiche avec la cause donnée par SQLite. La ligne `[NextGame] Startup failed: …` de la console n'a pas été vérifiée : sautée par décision du propriétaire (2026-12-14) |
| R06-3 Page ouverte dans un navigateur | S5 | ✅ Conforme | message affiché, aucune erreur dans la console du navigateur ; avec la correction A4 |

## Anomalies

### A1 Le glisser-déposer ne marche pas (R07-2, et R08-4 par la même cause)

- **Constaté** (2026-12-13, application installée) : le glisser-déposer « ne semble pas être mis
  en place » : on ne peut pas réordonner les cartes.
- **Cause** : sous Windows, la webview de Tauri a par défaut un gestionnaire natif du dépôt de
  fichiers sur la fenêtre (`dragDropEnabled`, vrai par défaut), qui capte les événements du
  glisser-déposer HTML5 sur lequel repose SortableJS. La documentation de Tauri demande de le
  désactiver pour utiliser le glisser-déposer HTML5 sous Windows. Les tests (happy-dom)
  appellent SortableJS sans passer par la webview : ils ne pouvaient pas le voir.
- **Correction** : `"dragDropEnabled": false` sur la fenêtre `main` de `tauri.conf.json` (la
  fenêtre est construite depuis cette config par `WebviewWindowBuilder::from_config`).
  NextGame ne reçoit aucun fichier déposé : rien n'utilise ce gestionnaire.
- **Test** : `tauri-config.spec.ts`, « leaves the drag and drop to the page » ; il échouait
  avant la correction, passe après.
- **Rejeu** : R07-2 et R08-4, avec l'installateur reconstruit. R07-2 rejoué le 2026-12-13 :
  le glisser-déposer dans une liste marche, le classement suit.

## Critères d'acceptation

- [x] L'installateur se construit et l'application installée démarre sans outil de
  développement lancé — construction : voir Vérifications ; installée par le `-setup.exe`,
  elle démarre sans serveur Vite (Installation, R06-1, R04-1 conformes, 2026-12-13).
- [x] Chaque scénario du guide a été joué — 37 / 37 (installation comprise). Un seul écart : la
  ligne de la console de R06-2, non vérifiée par décision du propriétaire.
- [x] Chaque anomalie est corrigée et rejouée, ou reportée avec accord — A1 et A2 (R07-2,
  R08-4), A3 (R07-10), A4 (R04-7, R06-2, R06-3) : corrigées, tests ajoutés, scénarios rejoués
  conformes.
- [x] Données réelles jamais modifiées sans le prévoir — vérifié à la fin, par les empreintes
  (voir « Remise en place des données »).
- [x] `npm run check`, `npm run test:coverage` et `cargo test` passent — au démarrage et à la
  clôture (voir Vérifications).

### A2 La carte glissée revient un instant à sa place (R07-2, et R08-4 par la même cause)

- **Constaté** (2026-12-13, après A1) : « oui, mais très rapidement ». C'est le risque noté dans
  le LOG de la phase 07 ; une anomalie selon la décision D5.
- **Cause** : l'action `sortable` remet l'élément à sa place dans le DOM (Svelte en est le
  maître), puis le store attend que le use case enregistre et que les listes soient relues avant
  de redessiner : entre les deux, la carte est à son ancienne place.
- **Correction** : le store des jeux montre le nouvel ordre tout de suite (`withGameMoved`, rangs
  affichés 1..N), avant l'appel à `moveGame` ; la relecture qui suit remplace cet aperçu par
  l'ordre enregistré, y compris après un échec. Même chose pour les valeurs des listes
  (`referenceLists.move`). C'est la suite proposée par les LOG des phases 07 et 08.
- **Tests** : `games.spec.ts` (« shows the new order before the move is saved… », avec un
  `moveGame` qui ne répond pas encore ; liste de souhaits ; avant la première lecture) et
  `referenceLists.spec.ts` (« shows the new order before it is saved… ») échouaient avant la
  correction. Après un échec, `ListsPage.spec.ts` et `AppRoot.spec.ts` attendent la relecture
  pour vérifier que l'ordre enregistré revient.
- **Rejeu** : R07-2 et R08-4. R07-2 rejoué le 2026-12-13 : plus de saut au dépôt.

### A3 Podium : le premier n'est pas centré quand la vue a moins de trois jeux (R07-10)

- **Constaté** (2026-12-13) : avec deux résultats, le 1ᵉʳ ne reste pas au centre. Le
  propriétaire demande de toujours montrer les trois places, « N/A » pour une place vide.
- **Cause** : le podium ne dessinait que les jeux présents ; sans 3ᵉ, les deux marches restantes
  se centraient ensemble.
- **Correction** : `RankingPodium` dessine toujours trois places ; une place sans jeu est un
  cadre en pointillé « N/A » (pas un bouton), à la hauteur d'une carte, sur sa marche.
- **Tests** : `RankingPage.spec.ts`, « always has three steps… » (filtre Steam, deux jeux) et
  « keeps the second and third places when a single game is ranked » ; ils échouaient sur
  l'ancien podium.
- **Rejeu** : R07-10, étape ajoutée au guide.

### A4 Le serveur de développement répond 500 (R04-6, deuxième lancement)

- **Constaté** (2026-12-14, `npm run tauri dev`) : la page affiche « Error: transport invoke
  timed out after 60000ms » (module runner SSR de Vite). Reproduit par moi avec `npm run dev`
  seul : la première requête dépasse 90 s, les suivantes répondent 500. Vider le cache de Vite
  (`node_modules/.vite/deps`) n'y change rien.
- **Cause** : Vite surveillait tout le projet, `src-tauri/target` compris. Après les builds de
  la recette, ce dossier contient environ 18 000 fichiers (11 Go) et le serveur se bloque. La
  configuration que Tauri recommande pour Vite exclut `src-tauri` de la surveillance ; elle
  manquait depuis la phase 00. L'application installée n'est pas touchée (pas de serveur Vite).
- **Correction** : `vite.config.ts`, `server.watch.ignored: ['**/src-tauri/**']`. Ensuite la
  page répond 200 en 3 s.
- **Test** : `tauri-config.spec.ts`, « dev server › does not watch the Rust folder » ; il échoue
  sans la correction.
- **Rejeu** : la suite de S5 (R04-7, R06-2, R06-3) se joue avec la correction.

## Changements de périmètre livrés

Validés par le propriétaire le 2026-12-13, notés dans le PRD de la phase 09 et, comme révision,
dans ceux des phases 03 et 08 (C1, C2).

### C1 « Got it » : un jeu de la liste de souhaits passe dans Owned, en tête

- **Domaine** : `rankOrder.changeOwned` place un jeu classable qui rejoint les possédés en tête
  (`unshift`), et toujours en fin de la liste de souhaits dans l'autre sens. Règle réécrite
  dans `domain-model.md`. Comme `setOwned` est aussi le chemin de la fiche, la règle vaut pour
  les deux.
- **Interface** : `GameCard` reçoit `onowned`, donné par `GameColumn` à la seule liste de
  souhaits ; la carte devient un cadre avec deux boutons (ouvrir, « Got it »), un bouton ne
  pouvant pas en contenir un autre. `ListsPage` appelle `games.setOwned`, puis affiche
  « … moved to the top of Owned. Open it to set its source. » (ou « … moved to Owned. … » pour
  un jeu terminé, sans rang). Un échec s'affiche par le store, sans message de succès.
- **Tests** : `rank-order.spec.ts` (en tête, les autres décalés ; jeu terminé sans rang),
  `setOwned.spec.ts`, `games.spec.ts` (enregistrement d'une fiche), `GameSheet.spec.ts` (même
  règle depuis la fiche), `ListsPage.spec.ts` (« Got it » sur la seule liste de souhaits ;
  déplacement immédiat, sans fiche, avec le message ; jeu terminé ; échec). L'aide `cardTitles`
  ne compte plus que les boutons « Open … ».
- **Contre-épreuves** : remettre la fin de liste dans `changeOwned` fait échouer 5 tests
  (domaine, use case, store, page Lists, fiche) ; retirer `onowned` de la liste de souhaits fait
  échouer les 4 tests de « Got it ». Code restauré ensuite.
- **Guide** : nouveau scénario R07-9.

### C2 Page « Platforms, sources & genres »

- `ValuesPage.svelte` (route `src/routes/lists/values`) reprend les trois `ReferenceListEditor`,
  avec un lien « ← Back to Lists » ; la page Lists a un bouton (lien) vers elle. `NavBar`
  met « Lists » en évidence sur `/lists` et ses sous-pages. `SettingsPage` perd la section des
  listes. Dans le dictionnaire, `settings.lists` devient `values`, `pages.values` est ajouté,
  `settings.sections.lists` retiré. L'adaptateur statique sert la route par son `fallback`,
  comme `/ranking`.
- **Tests** : les tests des listes de valeurs passent de `SettingsPage.spec.ts` à
  `ValuesPage.spec.ts` (plus : titre et lien de retour) ; `SettingsPage.spec.ts` vérifie qu'il
  ne reste que trois sections ; `NavBar.spec.ts` (`/lists/values` met Lists en évidence,
  `/listsx` rien) ; `ListsPage.spec.ts` (lien vers la page) ; la règle « aucune suppression »
  de `architecture.spec.ts` couvre aussi `ValuesPage.svelte`.
- **Guide** : nouveau scénario R08-0 ; R08-1 à R08-5 partent de la nouvelle page ; en-tête de la
  section Phase 08 mis à jour.

### C3 Jaquette plus grande dans la fiche

- `GameCover` reçoit `fit` : `cover` (recadrée, par défaut, pour les miniatures des cartes et du
  choix RAWG) ou `contain` (entière, sur fond uni). La fiche l'affiche en 256 × 160 px avec
  `contain` : l'image de RAWG est en paysage, celle d'IGDB en portrait, et les deux restent
  entières.
- **Test** : `GameSheet.spec.ts`, « shows the cover large and whole… » (miniature `cover` sur la
  carte, `contain` et `w-64` dans la fiche).
- **Guide** : l'attendu de R05-1 vérifie la jaquette de la fiche.

### C4 Podium de la page Ranking

- `RankingPodium.svelte` montre les trois premiers de la vue filtrée (`filters.apply`), la même que
  le tableau : il suit les filtres, le glisser-déposer et chaque changement. Ordre du DOM 1, 2, 3
  (lecture d'écran), placement visuel 2, 1, 3 par `order` ; marches or, argent, bronze
  (couleurs ajoutées au thème). Avec un filtre actif, « #N overall ». Chaque marche est un bouton
  « 1st: open Hades », distinct du bouton du titre dans le tableau.
- La couleur du Metascore passe dans `format/metascore.ts`, partagée par les cartes et le podium.
- **Tests** : `RankingPage.spec.ts`, bloc « Podium » (top 3 au-dessus des filtres, ordre visuel ;
  filtres et position globale ; caché sans résultat ; suit un glisser-déposer ; ouvre la fiche),
  et `metascore.spec.ts`.
- **Contre-épreuve** : donner au podium le classement complet au lieu de la vue fait échouer le
  test des filtres. Code restauré ensuite.
- **Guide** : nouveau scénario R07-10.

## Écarts avec le PRD

Aucun, hors les changements de périmètre ci-dessus.

## Vérifications

### Construction, 2026-12-13 (commit de démarrage)

- `npm run tauri build` : succès. Tauri télécharge WiX 3.14 et NSIS 3.13, puis produit
  `src-tauri\target\release\bundle\nsis\NextGame_0.1.0_x64-setup.exe` (2,82 Mio) et
  `…\msi\NextGame_0.1.0_x64_en-US.msi` (3,68 Mio). Un seul avertissement, sur l'identifiant
  (voir Suites).
- `npm run tauri build -- --debug` : succès, `src-tauri\target\debug\nextgame.exe` (version de
  débogage de D1).
- `npm run typecheck` : 1497 fichiers, 0 erreur, 0 avertissement.
- `npm run check` : 72 fichiers de test, 916 tests passés.
- `npm run test:coverage` : 100 % (1197 instructions, 599 branches, 468 fonctions,
  1023 lignes).
- `cargo test` : 5 passés.

### Clôture, 2026-12-14 (commit 979e804 et suivants, documentation seule)

- `npm run check` : typecheck sans erreur ; 74 fichiers de test, 949 tests passés.
- `npm run test:coverage` : 100 % (1222 instructions, 609 branches, 480 fonctions,
  1041 lignes).
- `cargo test` : 5 passés.
- Code temporaire de S5 (migration de test, `DB_URL` cassé) retiré : `git status` sans
  modification de code.
- Installateur : le dernier (2026-12-13 21:37) contient tout le code de l'application ; A4 ne
  touche que le serveur de développement (`vite.config.ts`, surveillance des fichiers), sans
  effet sur le build de production.

## Suites

Depuis le 2026-12-13, une nouvelle idée pendant la recette va ici ; seules les anomalies sont
corrigées dans la phase (changement de périmètre validé par le propriétaire).

- **Phase 10, bannière et jaquette** (décidé par le propriétaire) : deux images par jeu. Une
  bannière en paysage (`background_image` de RAWG) et une jaquette en portrait (cover d'IGDB).
  La fiche montre la bannière en haut, la jaquette posée dessus ; les cartes montrent la jaquette,
  ou la bannière à défaut. Aujourd'hui une seule URL, `cover_url`, reçoit l'une ou l'autre. Il
  faut un champ du domaine, une migration, un champ facultatif dans le format d'export (les
  anciens exports restent importables), la correspondance des API et la revue des métadonnées.
  À regrouper avec l'ajout d'une valeur depuis la fiche et la source demandée par « Got it »
  (ci-dessous).

- Ajouter une valeur (plateforme, source, genre) directement depuis la fiche d'un jeu, par une
  entrée « + New platform… » dans la liste déroulante : c'est au moment de ranger un jeu qu'on
  découvre la valeur manquante. Idée validée par le propriétaire (2026-12-13), pour après la V1.
- Glisser-déposer d'une liste à l'autre : exclu par le PRD de la phase 07, ce qui est confirmé
  par le propriétaire pendant la recette (2026-12-13). Le passage de la wish list à Owned se
  fait par le bouton « Got it » (changement de périmètre C1).
- « Got it » pourrait demander la source au moment du clic (petit menu), au lieu de renvoyer
  vers la fiche.
- Signaler une source manquante (R07-9, 2026-12-13) : un jeu possédé sans source ne se voit
  pas. La fiche pourrait mettre le champ « Source » en évidence (« Not set yet »), et la carte
  porter une marque discrète. Comportement actuel conforme au guide, donc pas une anomalie ;
  à regrouper avec l'idée précédente.
- Plateforme facultative (R07-5, demandé par le propriétaire le 2026-12-13) : pouvoir ajouter
  un jeu vite, sans plateforme, et le détailler plus tard. La liste (Owned ou wish list) reste
  obligatoire à l'ajout. Aujourd'hui `platformId` est obligatoire dans le modèle du domaine :
  il faut le rendre facultatif dans le domaine, la base (migration), le format d'export (les
  anciens exports restent importables), la fiche, les cartes et le filtre Platform (une entrée
  « No platform », comme « No source »). À regrouper avec la signalisation des champs manquants
  (idée précédente).
- Tauri avertit que l'identifiant `com.nextgame.app` se termine par `.app`, ce qui gêne sur
  macOS (extension des applications). Sans effet sur Windows ; le changer déplacerait le dossier
  de données (`%APPDATA%\<identifiant>`) et demanderait une reprise des données. À trancher
  avant une version macOS.
