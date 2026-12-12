# PRD — Phase 01 : Domaine

> Phase livrée le 2026-10-09, **révisée** le 2026-12-12 : le modèle a été réaligné sur le
> classeur Excel d'origine. Ce PRD décrit la cible révisée ; voir le LOG pour la vérification.

## Objectif

Toute la logique métier en TypeScript pur, sans aucune dépendance : le modèle décrit dans
[domain-model.md](../../REFERENCE/domain-model.md) et le classement décrit dans
[ranking-rules.md](../../REFERENCE/ranking-rules.md).

## Dépendances

Phase 00.

## Périmètre

### Value objects (`src/domain/value-objects/`)

- `ManualRank`, `Metascore`, `Minutes`, `PersonalRating` : types brandés et factories.
- `PlayStatus` (avec `isRankableStatus`), `ReleaseState`, `GameMode` : listes fixes avec codes
  et type guards.

### Entités (`src/domain/entities/`)

- `Game` et `createGame()` : tous les champs et invariants de domain-model.md, en particulier
  `sourceId = null` si non possédé, et `manualRank = null` si et seulement si le statut n'est
  pas classable.
- `ReferenceItem` et `createReferenceItem()`, plus les fonctions pures `renameReferenceItem`,
  `archiveReferenceItem`, `unarchiveReferenceItem` et la vérification d'unicité d'un libellé
  dans une liste.

### Services (`src/domain/services/`)

- `ranking.service.ts` : `rankGames()`, qui ignore les jeux non classables.
- `rankOrder.service.ts` : renumérotation d'une liste, fonctions pures qui renvoient une nouvelle liste aux rangs
  contigus après ajout, retrait, déplacement, changement de statut ou de possession.

### Ports (`src/domain/ports/`)

`GameRepository`, `ReferenceListRepository`, `GameMetadataProvider`, `DurationProvider`,
`BackupStorage`, avec les types qu'ils échangent (candidats de recherche, métadonnées,
durées). Rôles décrits dans domain-model.md.

### Nettoyage

Retirer ce que le nouveau modèle remplace : les énumérations figées `Platform`, `Genre`,
`Source`, `GameStatus`, les value objects `HLTB` et `Duration`, `HLTBProvider`, `HLTBData`,
`BackupService`, et le type inutilisé `GameList`.

### Tests (`src/tests/domain/`)

Tous les invariants, le classement (100 % de couverture imposée) et la renumérotation.

## Hors périmètre

Persistance, use cases, appels d'API, interface. Aucune dépendance externe, Zod compris.

## Critères d'acceptation

- [x] `src/domain/` n'importe rien en dehors de `src/domain/` (vérifiable par recherche).
- [x] `createGame()` refuse chaque violation d'invariant listée dans domain-model.md (un test par règle).
- [x] `rankGames()` respecte ranking-rules.md, ignore les jeux terminés ou abandonnés, et
  `npm run test:coverage` passe (100 % sur `ranking.service.ts` et `rankOrder.service.ts`).
- [x] Après chaque opération de renumérotation, les rangs de chaque liste valent 1..N sans trou.
- [x] Aucune fonction de suppression n'existe pour les `ReferenceItem`.
- [x] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Modèle réaligné sur l'Excel : listes paramétrables, statut et état de sortie séparés, trois durées HLTB, note et temps de jeu, jeux terminés hors classement | Les deux specs d'origine divergeaient et ne correspondaient pas à l'usage réel. Validé par le propriétaire du projet |
| 2026-12-12 | Règles précisées dans domain-model.md : identifiants au format UUID v4, doublons refusés, `releaseDate` réelle, `rawgId`/`igdbId` ≥ 1, unicité des libellés sensible aux accents, `rankGames` lève une erreur sur un jeu classable sans rang, `delete` ajouté à `BackupStorage`, renumérotation dans `rankOrder.service.ts` couverte à 100 %, `GameList` supprimé | Points laissés ouverts par le modèle, relevés en préparant la révision. Validé par le propriétaire du projet |
