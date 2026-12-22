# Phase 01 — Journal

## Livraison initiale (2026-10-09, commit `7d31414`)

Entité `Game`, value objects, `rankGames()`, ports, erreurs du domaine, 14 tests de classement.
La phase avait été codée d'après `_build_plan/prd.md` et non d'après le PRD de `docs/` : on
obtenait un hybride, avec des value objects (`Source`, `GameStatus`, `GameMode`, `Duration`)
que `Game` n'utilisait pas.

## Audit du 2026-12-12

L'ancien journal annonçait « invariants validés » et « 100 % de couverture ». En réalité :

- `metascore: 0` devenait `null` (`||` au lieu de `??`) ;
- `ManualRank`, `Metascore` et les durées acceptaient `NaN`, `Infinity` et les décimales ; un
  seul rang `NaN` cassait tout le classement ;
- `'Other'` faisait partie des types `Platform`, `Genre`, `Source` mais était refusé par leurs
  factories ;
- la couverture n'était pas mesurable (aucun outil installé).

Corrigé et testé (86 tests, 100 % sur `ranking.service.ts`), fusion `032b068`.

## Révision du 2026-12-12 (branche `phase/01-domain-revision`)

### Résumé

Le domaine correspond maintenant au modèle réaligné sur le classeur Excel. Plateformes,
sources et genres sont des `ReferenceItem` qu'on archive sans jamais les supprimer. Le statut
(`PlayStatus`) est séparé de l'état de sortie (`ReleaseState`). `Game` porte les trois durées
HLTB, la note et le temps de jeu. Les jeux terminés ou abandonnés n'ont pas de rang et sortent
du classement. `rankOrder.service.ts` garde chaque liste numérotée 1..N, et les ports suivent
domain-model.md. Les points que le modèle laissait ouverts ont été tranchés avec le
propriétaire avant de coder (commit `2326a72`).

### Critères d'acceptation

- [x] `src/domain/` n'importe rien en dehors de `src/domain/` : vérifié par
  `grep -rnE "from '[^.]|\.\./\.\./|import\(|fetch|require\(" src/domain` (aucun résultat).
  `grep -rnwE "crypto|window|document|localStorage" src/domain` ne trouve qu'un commentaire.
- [x] `createGame()` refuse chaque violation d'invariant de domain-model.md, avec un test par
  règle dans `src/tests/domain/game.spec.ts` : format UUID v4 de `id`, `platformId`,
  `sourceId` et `genreIds` ; titre vide ; rang obligatoire pour un statut classable et
  interdit sinon ; source sur un jeu non possédé ; doublons de genres et de modes ; date de
  sortie impossible ; `rawgId` et `igdbId` < 1 ou décimaux ; valeurs qui ont contourné les
  factories (rang, statut, état de sortie, mode, Metascore, quatre durées, note). Le
  tableau de domain-model.md a été relu ligne par ligne contre ces tests. `coverUrl` n'a pas
  de règle de format, donc pas de test de refus.
- [x] `rankGames()` respecte ranking-rules.md : l'exemple A, B, C, E, D, les jeux terminés ou
  abandonnés absents du résultat, une `ValidationError` sur un jeu classable sans rang, et
  l'entrée jamais modifiée. `npm run test:coverage` passe avec 100 % sur `ranking.service.ts`
  et `rankOrder.service.ts` (seuils dans `vitest.config.ts`), et 100 % sur tout `src/domain/`.
- [x] Après chaque opération de renumérotation, les rangs de chaque liste valent 1..N : la
  vérification `expectContiguous` de `src/tests/domain/rank-order.spec.ts` est appelée après
  chaque ajout, retrait, déplacement, changement de statut et de possession, ainsi qu'après
  la réparation de rangs incohérents.
- [x] Aucune fonction de suppression n'existe pour les `ReferenceItem` :
  `grep -rniE "delete|remove" src/domain/entities/ReferenceItem.ts src/domain/ports/ReferenceListRepository.ts`
  ne trouve que deux commentaires qui le rappellent. Un test vérifie aussi qu'aucun export de
  `ReferenceItem.ts` ne s'appelle `delete…` ou `remove…`.
- [x] `npm run check` passe (voir plus bas).

### Écarts avec le PRD

- `rankGames()` a changé dans le même commit que `Game` (`c6ab8ce`) et non à part : dès que
  `manualRank` devient nullable, l'ancien calcul ne compile plus. Les nouveaux cas de test
  sont dans `5772ebc`.
- Le seuil de couverture de `rankOrder.service.ts` est dans le commit du service (`90f6d40`)
  et non dans un commit séparé.
- Ajouts que le PRD ne liste pas, mais qu'imposent les décisions validées :
  - `isRankableGame()` et le type `RankableGame` dans `Game.ts`. C'est le seul endroit qui dit
    si un jeu est classé, partagé par le classement et la renumérotation. Il lève l'erreur sur
    un jeu classable sans rang.
  - `src/domain/validation/formats.ts` (`isUuidV4`, `isIsoDate`), utilisé par `Game` et
    `ReferenceItem`.
  - Les libellés français des trois énumérations fixes (`PLAY_STATUS_LABELS`…), prévus dans
    le plan validé.
- `appendGame()` refuse un identifiant déjà présent : sans ce contrôle, deux jeux auraient
  le même id dans le résultat.
- `GameMetadataProvider.name` (texte libre) devient `id: 'rawg' | 'igdb'`, pour savoir s'il
  faut remplir `rawgId` ou `igdbId`.
- Les tests restent à plat dans `src/tests/domain/`, comme les tests existants, alors que
  testing.md demande la même arborescence que `src/`. Cet écart existait déjà.

### Vérifications

Toutes les commandes ont été lancées le 2026-12-12 depuis `D:\SamPerso\Repos\NextGame`.

`npm run check` :

```
> svelte-kit sync && tsc --noEmit
> vitest run
 Test Files  7 passed (7)
      Tests  217 passed (217)
```

`npm run test:coverage` (seuils à 100 % respectés) :

```
No files with missing coverage.
16 files fully covered.
10 empty files skipped.
Statements   : 100% ( 193/193 )
Branches     : 100% ( 161/161 )
Functions    : 100% ( 56/56 )
Lines        : 100% ( 156/156 )
```

`npm run build` :

```
✓ built in 12.60s
> Using @sveltejs/adapter-static
  Wrote site to "build"
  ✔ done
```

`npm run tauri dev` n'a pas été lancé : la révision ne touche que `src/domain/`, que
l'application n'utilise pas encore.

### Suites

- `ReferenceListRepository` n'a pas de `saveAll`. `reorderReferenceItems` (phase 03)
  enregistrera donc les entrées une par une, sans garantie que tout passe ou rien. À
  rediscuter en phase 02 ou 03.
- La contrainte d'unicité de la phase 02 (« insensible à la casse ») ne suffira pas à elle
  seule. `COLLATE NOCASE` de SQLite ne replie la casse que pour l'ASCII : « É » et « é » y
  restent différents, alors que le domaine les tient pour égaux. C'est `assertUniqueLabel`
  qui fait foi, et les use cases doivent l'appeler.
- Les fonctions de `rankOrder.service.ts` reçoivent la date (`now`) en paramètre : les use
  cases de la phase 03 fournissent l'horloge. Elles renvoient tels quels les jeux qui n'ont
  pas changé, ce qui permet de n'enregistrer que ceux qui ont changé.
- Les `.gitkeep` des dossiers du domaine qui contiennent maintenant des fichiers peuvent être
  retirés.
