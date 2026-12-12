# Phase 03 — Journal

Terminée le 2026-12-12 : les 7 critères sont vérifiés.

## Résumé

`src/application/` contient un use case par action de l'utilisateur : six qui modifient les
jeux, deux lectures (`getRanking`, `listGames`), six sur les listes paramétrables, plus le
filtre pur `filterGames`. Chaque entrée est validée par Zod (`src/application/dto/`), puis le
domaine applique ses règles et sa renumérotation. Seuls les jeux modifiés sont enregistrés.
`createUseCases` reçoit les ports, l'horloge et le générateur d'identifiants. Le port
`ReferenceListRepository` gagne un `saveAll` atomique, pour réordonner une liste.

Les points que le PRD laissait ouverts ont été tranchés avec le propriétaire avant de coder :
voir « Changements de périmètre » du PRD (commit `c4caa67`).

## Critères d'acceptation

- [x] Chaque use case est testé avec les fakes de `src/tests/fakes/` (`InMemoryGameRepository`,
  `InMemoryReferenceListRepository`, typés par le port, écritures tout ou rien, `failNext()`
  pour simuler un échec), cas nominal et cas d'erreur. Fichiers dans
  `src/tests/application/use-cases/` : `addGame`, `updateGame`, `deleteGame`, `moveGame`,
  `setOwned`, `setStatus`, `readGames` (`getRanking`, `listGames`), `referenceLists` (les six
  use cases des listes). Erreurs couvertes : entrée mal formée, règle du domaine violée,
  `NotFoundError` (jeu, plateforme, source, genre ou entrée inconnus), entrée archivée, donnée
  corrompue, échec du repository (rien n'est modifié).
- [x] Contiguïté : `expectContiguous` (déplacé dans `src/tests/helpers/`) est appelé après
  `addGame` (3 fois), `deleteGame` (2), `moveGame` (2), `setOwned` (3) et `setStatus` (4),
  compté par `grep -c "expectContiguous(" src/tests/application/use-cases/*.spec.ts`.
  `updateGame` ne touche pas aux rangs : son test vérifie que le rang et les autres jeux sont
  inchangés.
- [x] `setStatus` : test « takes a finished game out of the ranking, and puts it back at the end
  as to do » : le jeu absent de `getRanking`, sa liste renumérotée, puis rang 3 (fin de liste)
  au retour en « À faire ».
- [x] `filterGames` (`src/tests/application/services/filterGames.spec.ts`) : un test par
  critère (source, « sans source », statut, état de sortie, plateforme, Metascore minimum,
  maximum et bornes incluses, mode, genre, titre sans casse ni accents), combinaisons, sans
  critère, entrée non modifiée, filtre mal formé. La position globale et la position filtrée
  sont vérifiées ensemble.
- [x] Aucune suppression d'entrée de liste : `grep -rniE "delete|remove" src/application` ne
  trouve que `deleteGame` (qui appelle `deps.games.delete`), le `removeGame` du domaine et des
  commentaires. Le port n'a pas de `delete`, et le test de `createUseCases` vérifie la liste
  exacte des use cases exposés.
- [x] `grep -rnE "from '[^']*(infrastructure|presentation|routes|composition-root)" src/application`
  : aucun résultat.
- [x] `npm run check` passe : 398 tests (sortie plus bas).

Contre-épreuve : en neutralisant la règle des entrées archivées dans
`references.service.ts`, 7 tests échouent (`addGame` et `updateGame`). Le fichier a ensuite été
remis en l'état.

## Écarts avec le PRD

- Ajouts que le PRD ne liste pas :
  - `src/application/dependencies.ts` : type `UseCaseDependencies` et noms des trois listes ;
  - des fonctions communes dans `src/application/services/` : conversion des champs en value
    objects, contrôle des références, jeux modifiés, lecture d'une entrée de liste ;
  - `filterGames` valide aussi ses critères avec Zod et figure dans `createUseCases` ;
  - `archiveReferenceItem` et `unarchiveReferenceItem` partagent un fichier.
- `listGames` n'a pas d'entrée, donc pas de schéma Zod.
- `addGame` exige `status` et `releaseState` : pas de valeur par défaut.
- Les messages d'erreur sont en anglais, comme ceux du domaine. Les présenter à l'utilisateur en
  français, avec ce qu'il doit faire, relève de la phase 06.
- `src/application/` entre dans la mesure de couverture (`vitest.config.ts`), sans seuil
  imposé ; testing.md mis à jour (il ne citait que le domaine).

## Vérifications (2026-12-12)

Lancées depuis `D:\SamPerso\Repos\NextGame`, sur la branche `phase/03-use-cases`.

`npm run check` :

```
 Test Files  23 passed (23)
      Tests  398 passed (398)
```

`npm run test:coverage` (domaine, application et infrastructure) :

```
Statements   : 100% ( 459/459 )
Branches     : 100% ( 267/267 )
Functions    : 100% ( 164/164 )
Lines        : 100% ( 391/391 )
```

`npm run build` : « Wrote site to "build" ✔ done ».

`npm run tauri dev` n'a pas été lancé : les use cases ne sont branchés sur l'application qu'en
phase 06, et la partie Rust n'a pas changé.

## Suites

- `deleteGame` n'est pas atomique (choix validé). Si cela gêne, un `deleteAndSaveAll` sur
  `GameRepository` le rendrait atomique.
- Chaque use case qui touche les rangs relit tous les jeux : sans problème pour quelques
  centaines de jeux.
- `src/application/` est à 100 % sans seuil ; un seuil dans `vitest.config.ts` le garantirait.
- `src-tauri/Cargo.lock` est modifié dans le répertoire de travail (format 3 → 4, sans doute un
  cargo plus récent) ; il n'a pas été commité avec la phase.
