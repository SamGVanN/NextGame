# Phase 11 — Journal

## Résumé

« Fill missing metadata » sur la page Lists remplit d'un coup les champs vides de tous les jeux
depuis RAWG ou IGDB ([issue #5](https://github.com/SamGVanN/NextGame/issues/5)). Un résultat est
pris sans demander quand il désigne le jeu (identifiant déjà connu, titre exact unique, ou titre
exact départagé par l'année) ; les autres jeux à résultats passent ensuite par une file de choix
jeu par jeu, sans nouvel appel d'API ; un bilan liste ce qui reste à faire à la main. Une
sauvegarde automatique précède le traitement. Le menu de « Got it » et le nouveau menu partagent
le composant `MenuButton`.

## Critères d'acceptation

- [x] Documentation — `domain-model.md` (section « Remplissage en masse »), `api-providers.md`
  (section du même nom) et `data-safety.md` (sauvegardes automatiques) décrivent le choix du
  résultat, les champs vides seulement et la sauvegarde avant.
- [x] `findCandidateForGame` et `hasFieldToFill` — `src/tests/domain/candidate-match.spec.ts` et
  `enrichment.spec.ts` : identifiant trouvé, absent des résultats, de l'autre API ; titre exact
  unique ; plusieurs titres exacts départagés ou non par l'année ; titre différent de la même
  année ; aucun résultat ; champs propres à chaque API. Couverture 100 % (résumé ci-dessous).
- [x] `fillMissingMetadata` — `src/tests/application/use-cases/fillMissingMetadata.spec.ts`
  (19 tests) : champs vides seulement, jamais de remplacement ; jeux sans rien à remplir non
  recherchés, ordre des titres ; identifiant connu ; année ; jeux à choisir avec leurs résultats,
  `no_result`, `id_not_found` ; IGDB ; jeu supprimé pendant le traitement.
- [x] File de choix — `src/tests/presentation/stores/metadataFill.spec.ts` (choix, Skip, Stop
  choosing, choix qui échoue, actions ignorées pendant un choix) et
  `src/tests/presentation/pages/ListsPage.spec.ts` (choix au clic, touches `1`–`9` et `S`,
  touche avec Ctrl ignorée, fermeture de la fenêtre).
- [x] Sauvegarde — tests « makes an automatic backup of the library before any change »,
  « changes nothing and makes no backup when no game has a field to fill », « searches nothing
  when the automatic backup fails ».
- [x] Erreurs et arrêt — use case : `not_configured`, `invalid_credentials`, `network_error`
  arrêtent en gardant les jeux faits ; échec d'enregistrement arrête ; réponse inattendue et date
  impossible mettent le jeu en échec et le traitement continue ; arrêt demandé respecté. Store :
  erreur seule sans bilan quand rien n'est fait, bilan « interrupted » sinon, valeur refusée
  journalisée en `error`, erreur du fournisseur non journalisée deux fois.
- [x] Page Lists — `ListsPage.spec.ts`, bloc « Fill missing metadata » (8 tests) : menu RAWG /
  IGDB, une seule API appelée, progression et Stop, file puis bilan, fiche ouverte depuis le bilan
  et bilan revenu à sa fermeture, message quand rien n'est à remplir. Les tests de « Got it »
  passent inchangés sur `MenuButton`.
- [x] Scénarios R11-1 à R11-5 écrits dans le guide de recette, puis joués par le propriétaire
  (ci-dessous). Le guide a été retiré le 2026-12-22 (voir « Écarts ») ; il reste dans
  l'historique Git.
- [x] `npm run check` et `npm run test:coverage` passent (sorties ci-dessous).

## Écarts avec le PRD

- Le PRD a été complété le jour même, avant tout code, après une seconde demande du
  propriétaire (2026-12-22) : file de choix pour les jeux à plusieurs résultats (après la
  recherche, pas pendant) et départage par l'année. Le texte initial ne prévoyait qu'un bilan.
- Bilan : les jeux complétés sont listés dans un bloc repliable, en plus de leur nombre, pour
  pouvoir ouvrir leur fiche.
- Guide de recette retiré sur décision du propriétaire (branche `docs/remove-acceptance-guide`) :
  les scénarios R11 n'existent plus que par leur résultat, ci-dessous.
- Fusion avec `main` avant la clôture : `main` avait reçu `fix/duplicate-titles` (recherche dans
  les listes, titres uniques), `fix/duplicate-external-ids` (identifiants RAWG et IGDB uniques)
  et `feature/add-game-to-wishlist-top`. Conflits résolus sur `ListsPage.svelte` et son test
  (les deux côtés gardés). Le remplissage contournait la règle des identifiants uniques : il
  l'applique désormais, un jeu dont le résultat est un autre jeu de la bibliothèque est en échec
  dans le bilan (tests « notes in failure a game whose result has the id of another game » du
  use case et « lists a game whose result is another game of the library » du store).

## Vérifications

`npm run check`, le 2026-12-22, sur la branche `phase/11-fill-missing-metadata` :

```
COMPLETED 1517 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS
Test Files  77 passed (77)
     Tests  1031 passed (1031)
```

`npm run test:coverage` : 77 fichiers, 1031 tests, seuils passés. Résumé
(`--coverage.reporter=text-summary`) :

```
Statements   : 100% ( 1421/1421 )
Branches     : 100% ( 735/735 )
Functions    : 100% ( 543/543 )
Lines        : 100% ( 1216/1216 )
```

`npm run build` : « Wrote site to "build" ». Pas de changement dans `src-tauri/` : `cargo test`
non relancé.

Après la fusion avec `main` (même jour, même branche) : `npm run check` donne
`COMPLETED 1520 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS`, `Test Files 78 passed (78)`,
`Tests 1091 passed (1091)` ; couverture 100 % (Statements 1464/1464, Branches 775/775,
Functions 557/557, Lines 1252/1252) ; `npm run build` : « Wrote site to "build" ».

### Intégration de l'issue #6 (jeux en double)

Demandée par le propriétaire le 2026-12-22 : `main` a reçu en local, sans validation,
`fix/duplicate-titles` (b616bc4, fusion b18241f) et `fix/duplicate-external-ids` (8bf5a68,
fusion 56c9a5e), gardés. Vérifié sur la pointe de `phase/11-fill-missing-metadata` :

1. Remplissage en masse :
   - a. Deux jeux d'un même remplissage qui reçoivent le même résultat (deux titres enregistrés
     avant la règle d'unicité) : le second est en échec `DuplicateGameError` (`by: 'rawgId'`),
     non enregistré. `fill()` relit `findAll` avant chaque enregistrement. Test ajouté : « fails
     the second of two games of the same filling that get the same result, without saving
     it ».
   - b. Le bilan montre, pour cet échec, `t.errors.duplicateGame(existingTitle, by)` : le jeu
     déjà présent, le champ commun et quoi faire. L'utilisateur le voit, le journal est en
     `info`, comme dans le reste de l'application (test du store « lists a game whose result is
     another game of the library »).
   - c. File de choix : un choix refusé pour doublon (`applyMetadata`) s'affiche avec
     `t.errors.duplicateGame`, est journalisé en `info`, et le jeu reste « à faire »
     (`choice_failed`), non compté comme complété. Test ajouté : « shows a choice refused
     because it is another game of the library ».
2. `ListsPage.svelte` résolu : champ « Search a title » présent, `complete={!searching}` sur les
   deux colonnes, `shown` dérivé de `games.lists`, que le remplissage relit. Test ajouté : « works
   while a search is typed, and the filtered lists show what was filled » (tous les jeux sont
   remplis, la recherche reste, la carte filtrée montre la bannière). Les blocs « Search in the
   lists », « Adding a game already in the library » et « Adding a game whose RAWG id is already
   in the library » existent et passent.
3. `addGame` : `assertNotInLibrary` reste avant `insertGame` ; les tests de doublons
   d'`addGame.spec.ts` passent.
4. Les scénarios RI6-1 à RI6-3 ont disparu avec le guide de recette. Où les reprendre est à
   décider par le propriétaire (voir Suites).
5. `npm run check` : `COMPLETED 1520 FILES 0 ERRORS 0 WARNINGS`, `Tests 1094 passed (1094)`.
   `npm run test:coverage` : 1094 tests, seuils passés (100 % imposé sur `ranking.service.ts` et
   `rankOrder.service.ts`), résumé 100 % (Statements 1464/1464, Branches 775/775, Functions
   557/557, Lines 1252/1252). `npm run build` : « Wrote site to "build" ».

Écart trouvé : un seul, le remplissage qui contournait l'unicité des identifiants, corrigé par
17ac7d5 (voir « Écarts »). Aucun autre bug d'intégration.

### Doublons dans le remplissage : comportement choisi par le propriétaire

Question du propriétaire le 2026-12-22 : que se passe-t-il si l'utilisateur choisit dans la file
un résultat dont l'identifiant est déjà dans la bibliothèque ? Constat sur ea238c6 : aucun doublon
n'était créé (`applyMetadata` refusait), mais le résultat restait cliquable, le refus arrivait en
notification d'erreur derrière la fenêtre de la file, et le bilan disait seulement « The chosen
result could not be applied », sans le jeu en cause. Un résultat pris sans demander était rangé
dans « Failed », alors que ce n'est pas une erreur.

Trois cas posés au propriétaire, réponses :

| Cas | Choix |
|---|---|
| Dans la file, un résultat déjà dans la bibliothèque | Grisé, avec « Already in your lists: <titre> » ; ni le bouton ni la touche ne le choisissent |
| Pris sans demander, le seul résultat qui désigne le jeu est déjà un autre jeu | « To complete by hand », avec le jeu déjà présent nommé, pas dans « Failed » |
| Tous les résultats d'un jeu sont déjà dans la bibliothèque | Le jeu ne passe pas par la file : « To complete by hand », « Every RAWG result is already in your lists » |

Réalisé :

- `fillMissingMetadata` : `DuplicateGameError` donne `skipped` `in_library` (avec
  `existingTitle`) ; les résultats à choisir sont marqués (`takenBy`) à la fin de la recherche, sur
  la bibliothèque à jour, pour qu'un jeu complété plus tard dans la même recherche compte ; un jeu
  dont tous les résultats sont pris devient `all_in_library`.
- Store `metadataFill` : marque aussi les identifiants pris par les choix de la file ;
  `choose` ignore un résultat pris ; un jeu dont tous les résultats sont pris est sauté. Ces cas
  sont journalisés en `info` : l'utilisateur les voit dans le bilan.
- `FillChoiceDialog` (ligne grisée, bouton désactivé, touche sans effet) et `FillSummaryDialog`
  (motif avec le titre du jeu déjà présent).
- `applyMetadata` garde sa vérification au moment d'enregistrer : un identifiant pris entre la
  recherche et le choix est encore refusé (`choice_failed`, notification).
- Tests : 4 nouveaux dans `fillMissingMetadata.spec.ts`, `metadataFill.spec.ts` réécrit pour ces
  cas (résultat grisé non appliqué, choix de la file qui prend un identifiant, tous les résultats
  pris, refus tardif), 1 nouveau test de page (grisé, touche 1 sans effet, motifs du bilan, aucun
  identifiant en double en base).
- Vérifié : `npm run check` : `COMPLETED 1520 FILES 0 ERRORS 0 WARNINGS`, `Tests 1101 passed
  (1101)` ; `npm run test:coverage` : passe, 100 % (Statements 1495/1495, Branches 795/795,
  Functions 566/566, Lines 1278/1278) ; `npm run build` : « Wrote site to "build" ».
- Non essayé dans l'application lancée.

Recette jouée par le propriétaire le 2026-12-22, avec `npm run tauri dev` et sa clé RAWG (dossier
de données de l'application installée) :

- R11-1 : conforme, sauf Échap sur le menu, non essayé ;
- R11-2 et R11-3 : conformes ;
- R11-4 : seulement la relance depuis RAWG quand tous les jeux étaient déjà remplis ; IGDB et
  « Stop » non essayés ;
- R11-5 : conforme.

Non joué : IGDB (R11-4), Échap sur le menu (R11-1), « Stop » pendant la recherche (R11-4). Ces
cas restent couverts par les tests automatiques de la page Lists.

## Suites

- Les jeux sans Metascore sur RAWG restent « à remplir » et sont recherchés à chaque traitement.
  Si la durée gêne, retenir les jeux déjà recherchés sans résultat utile.
- Les pauses de 250 ms entre deux recherches valent pour RAWG aussi, qui n'a pas de limite par
  seconde documentée. Elles pourraient passer dans l'adaptateur IGDB, seul concerné.
- [Issue #4](https://github.com/SamGVanN/NextGame/issues/4) : simplifier la configuration d'IGDB.
- Plus de guide de recette (propriétaire, 2026-12-22) : les cas de doute sont posés au
  propriétaire pendant le développement. Les scénarios RI6-1 à RI6-3 de l'issue #6 sont couverts
  par les tests automatiques (blocs « Search in the lists », « Adding a game already in the
  library », « Adding a game whose RAWG id is already in the library » et le remplissage).
