# Phase 07 — Journal

Terminée le 2026-12-13 : les 7 critères sont vérifiés. Les essais dans l'application sont
reportés à la recette de la phase 09 (R07-0 à R07-8 du guide, sur le fichier
`recette-20-jeux.json`).

## Résumé

- **Lists** : les deux listes côte à côte, dans leur ordre. Un glisser-déposer à l'intérieur
  d'une liste appelle `moveGame`. Les jeux terminés et abandonnés sont dans une section repliée.
  « Add a game » cherche le titre sur RAWG ou le laisse saisir à la main.
- **Fiche de jeu** (fenêtre modale) : tous les champs, durées en heures. « Save » n'envoie que
  ce qui a changé. La recherche RAWG ou IGDB passe par une fenêtre de choix si le titre ne
  désigne pas un seul jeu, puis par une revue où un champ rempli ne change que si sa case est
  cochée. La suppression demande une confirmation.
- **Ranking** : le classement des deux listes, huit filtres et la recherche dans les titres, la
  position dans la vue filtrée, et les terminés à part sur demande.
- La mention « Data from RAWG » ouvre https://rawg.io/ dans le navigateur, par
  `tauri-plugin-opener`, derrière un port `LinkOpener`.

## Critères d'acceptation

- [x] Glisser un jeu met à jour les rangs et le classement immédiatement, et l'ordre survit à
  un redémarrage :
  - `ListsPage.spec.ts`, « moves a game by drag and drop… » : après le glisser, les cartes et
    les rangs affichés (1, 2, 3) suivent le nouvel ordre, et le stockage aussi ;
  - même fichier, « keeps the order after a restart » : `restartOn()` construit une nouvelle
    application sur le même stockage, et l'ordre est gardé. La persistance SQLite elle-même
    est testée depuis la phase 02 (`game-repository.spec.ts`) ;
  - `RankingPage.spec.ts`, « follows a move in the lists at once » : les pages Lists et
    Ranking sont affichées ensemble, et le classement suit le glisser ;
  - `sortable.spec.ts` (5 tests) : rien ne sort d'une liste ni n'y entre, l'élément est remis
    à sa place pour Svelte, un dépôt au même endroit ne fait rien ;
  - contre-épreuve : sans l'appel à `onmove` dans `sortable.ts`, 4 tests échouent.
  Le geste réel de la souris n'est pas jouable dans happy-dom : `dragInList()` rejoue les
  étapes de SortableJS. Le geste lui-même et le retour éventuel de la carte avant son
  placement sont dans R07-2.
- [x] « Terminé » retire le jeu du classement ; l'interrupteur le fait réapparaître :
  - `RankingPage.spec.ts`, « a game set to Finished leaves the ranking… » : passé à Finished
    dans sa fiche, Celeste sort du classement, les suivants remontent, et « Show finished »
    l'affiche dans la section à part, sans position ;
  - « are hidden by default, and shown apart without position by the switch », « follow the
    filters too » ;
  - `GameSheet.spec.ts`, « puts the rating and time played first once the game is finished… » :
    la section « Your verdict » passe en tête de la fiche ;
  - contre-épreuve : sans la section des terminés, 3 tests échouent.
- [x] Chaque filtre fonctionne seul et combiné, et la position filtrée est correcte :
  - `RankingPage.spec.ts`, 12 tests sur l'interface : source (dont « No source »), statut,
    état de sortie, plateforme, Metascore minimum et maximum, mode, genre, recherche (sans
    casse ni accents), combinaisons, « Clear filters ». Chaque test vérifie la position
    globale et la position filtrée de chaque ligne ;
  - la règle `filterGames` est testée depuis la phase 03 (`filterGames.spec.ts`) ;
  - contre-épreuves : avec la position globale au lieu de la position filtrée, 12 tests
    échouent ; avec le filtre de genre ignoré, 3 tests échouent.
- [x] L'enrichissement ne remplace jamais un champ rempli sans que sa case soit cochée :
  - `GameSheet.spec.ts` : un jeu a un Metascore de 50, RAWG propose 87. Sans rien cocher, le
    Metascore reste 50 et les champs vides sont remplis. En cochant « Replace », il passe à
    87. Une revue annulée ne change rien ;
  - la règle est appliquée par `applyMetadata` et `pickEnrichment` (phase 05) ; la revue
    (`metadataReview.ts`, 5 tests) ne fait que l'afficher ;
  - contre-épreuve : avec toutes les cases cochées d'office, le test échoue.
- [x] Une valeur archivée reste affichée sur les jeux qui l'utilisent et n'est plus proposée
  pour les autres :
  - `GameSheet.spec.ts` : sur le jeu qui les utilise, « Dreamcast (archived) »,
    « Origin (archived) » et « Zombies (archived) » sont proposés et sélectionnés. Ils ne sont
    proposés ni à un autre jeu, ni à un nouveau ;
  - `ListsPage.spec.ts` : la carte affiche « Dreamcast » ;
  - `RankingPage.spec.ts` : les filtres proposent une valeur archivée tant qu'un jeu l'utilise
    (décision D7) ;
  - contre-épreuve : avec toute la liste proposée au lieu de `choices()`, 2 tests échouent.
- [x] Vérifications à la main avec une vingtaine de jeux : R07-0 à R07-8 dans la section
  Phase 07 du [guide de recette](../phase-09-recette/GUIDE.md). Elles partent de
  `recette-20-jeux.json`, une sauvegarde de 20 jeux. Le test `recette-data.spec.ts` vérifie
  que ce fichier s'importe. Il vérifie aussi, avec les vrais `getRanking` et `filterGames`, le
  classement attendu de R07-0 et chaque ligne du tableau des filtres de R07-4. Les scénarios
  R05-1, R05-3 et R05-4 sont alignés sur les libellés réels.
- [x] `npm run check` passe (sortie plus bas).

## Écarts avec le PRD

Décisions validées au démarrage : voir « Changements de périmètre » du PRD. En plus :

- **Mention RAWG** : en bas des pages Lists et Ranking, dans la fiche, dans « Add a game », et
  dans les fenêtres de choix et de revue d'un résultat RAWG. Les conditions de RAWG demandent
  le lien « from every page where the data of RAWG is used ».
- **Script du plugin opener désactivé** (`open_js_links_on_click(false)`). Ce script ouvre seul
  les liens `target="_blank"`, mais n'affiche pas ses échecs (lu dans `init-iife.js` du
  plugin 2.7.3). Un échec passe donc par `LinkOpener` et s'affiche dans un toast.
- **Titres des fenêtres** : la première étape s'appelle « Add a game », la fiche d'un nouveau
  jeu « New game », pour qu'on ne les confonde pas.
- Composants que le PRD ne liste pas :
  - `TextField`, `NumberField`, `TextArea`, `Checkbox`, `ConfirmDialog`, testés dans
    `Fields.spec.ts` ;
  - `GameCover`, avec l'initiale du titre quand l'image manque ou ne charge pas ;
  - `GameCard`, `GameColumn`, `GameSheet`, `AddGameDialog`, `CandidatePicker`,
    `MetadataReview`, `RankingFilters`, `RankingTable`, `RawgCredit` ;
  - `Modal` gagne une largeur (`size`) et un contenu qui défile.
- Modules `.ts`, couverts à 100 % :
  - `forms/gameForm.ts` : valeurs de la fiche, entrée de `addGame`, ce qui a changé ;
  - `forms/metadataReview.ts` et `forms/options.ts` ;
  - `format/duration.ts` ;
  - `dnd/sortable.ts` ;
  - `stores/metadataSearch.svelte.ts` ;
  - `links.ts`.
  Le store des jeux gagne `find`, `all`, `saveGame` et `applyMetadata`.
- La note se saisit comme un nombre (pas de 0,5), pas avec des étoiles.
- Le tableau du classement montre le rang manuel sans dire de quelle liste il vient, comme les
  colonnes du PRD.
- Doublures de test : `FakeLinkOpener` ; `FakeMetadataProvider.willAnswer()`.
- Les tests du projet `core` plantent quand on les lance depuis Git Bash (lecteur `d:` en
  minuscule), comme le signale déjà testing.md. Ils sont lancés depuis PowerShell.

## Vérifications (2026-12-13)

Lancées depuis `D:\SamPerso\Repos\NextGame` (PowerShell), sur la branche
`phase/07-ui-main-views`.

`npm run check` :

```
COMPLETED 1482 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS
 Test Files  67 passed (67)
      Tests  842 passed (842)
```

`npm run test:coverage` (domaine, application, infrastructure et `.ts` de la présentation) :

```
Statements   : 100% ( 1054/1054 )
Branches     : 100% ( 566/566 )
Functions    : 100% ( 390/390 )
Lines        : 100% ( 906/906 )
```

`npm run build` : « Wrote site to "build" ✔ done ».

`cargo check` : aucun avertissement. `cargo test` : 5 tests passés.

Dépendance (skill `dependency-compatibility`) :
- `@tauri-apps/plugin-opener` 2.7.3 dépend de `@tauri-apps/api` ^2.12.0 ; la version
  installée, 2.13.0, est partagée par tous les plugins (`npm ls @tauri-apps/api`) ;
- crate `tauri-plugin-opener` 2.7.3, sur `tauri` 2.13.0 (`cargo tree -i tauri-plugin-opener`) ;
- portée : `opener:allow-open-url` limité à `https://rawg.io/`, vérifié par
  `tauri-config.spec.ts`. Le code du plugin (`scope.rs`, `commands.rs`) refuse toute autre
  adresse ;
- `npm audit` identique avant et après : 0 vulnérabilité en production, les 8 mêmes en dev
  (1 faible, 6 modérées, 1 élevée).

Les commandes de build et de lancement ne changent pas : `development.md` reste à jour.
`npm run tauri dev` : non lancé, essais reportés à la recette (R07-0 à R07-8).

## Suites

- Si la carte glissée revient un instant à sa place avant de se placer (R07-2), réordonner la
  liste dans le store avant l'appel à `moveGame`.
- Le tableau du classement pourrait dire à quelle liste se rapporte le rang manuel (deux jeux
  peuvent avoir le rang 1).
- Les filtres sont gardés quand on change de page, mais pas après un redémarrage.
- Les jaquettes ne sont pas gardées en cache : hors ligne, la carte montre l'initiale du titre.
- Vitest suggère `pool: 'vmThreads'` pour créer happy-dom moins souvent (environ 60 % du temps
  des tests de l'interface).
