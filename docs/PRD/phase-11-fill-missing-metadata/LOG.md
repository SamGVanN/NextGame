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
- [x] Scénarios R11-1 à R11-5 écrits dans le [guide de recette](../phase-09-recette/GUIDE.md).
- [x] `npm run check` et `npm run test:coverage` passent (sorties ci-dessous).

## Écarts avec le PRD

- Le PRD a été complété le jour même, avant tout code, après une seconde demande du
  propriétaire (2026-12-22) : file de choix pour les jeux à plusieurs résultats (après la
  recherche, pas pendant) et départage par l'année. Le texte initial ne prévoyait qu'un bilan.
- Bilan : les jeux complétés sont listés dans un bloc repliable, en plus de leur nombre, pour
  pouvoir ouvrir leur fiche.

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
