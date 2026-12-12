# Règles de classement — NextGame

> **Le cœur du projet.** Cette règle doit toujours être juste et testée à 100 %.
> Elle reprend exactement le calcul du classeur Excel d'origine.

## Entrée

Les jeux **classables** des deux listes (possédés et non possédés). Un jeu terminé ou abandonné
n'est pas classable et n'entre pas dans le calcul (voir
[domain-model.md](./domain-model.md#statut-et-classement)).

Un jeu classable sans `manualRank` est une donnée corrompue (`createGame()` l'interdit) :
`rankGames` lève une `ValidationError` au lieu de l'ignorer.

## Score final

```
finalScore = manualRank × (owned ? 1 : 2)
```

Plus le score est **bas**, plus le jeu est prioritaire.

| Jeu | owned | manualRank | finalScore |
|---|---|---|---|
| A | oui | 1 | 1 |
| B | oui | 2 | 2 |
| C | non | 1 | 2 |
| E | oui | 3 | 3 |
| D | non | 2 | 4 |

Ordre obtenu : **A, B, C, E, D**.

## Départage, dans cet ordre

1. `finalScore` croissant.
2. À score égal, le jeu **possédé** passe devant.
3. À score et possession égaux, ordre alphabétique du titre (`localeCompare`).

Comme les rangs sont contigus dans chaque liste, le cas 3 ne se produit qu'avec des données
incohérentes ; il garantit malgré tout un ordre déterministe.

Les trois critères s'appliquent dans **un seul** comparateur :

```typescript
rankable.sort((a, b) =>
  a.finalScore - b.finalScore ||
  Number(b.game.owned) - Number(a.game.owned) ||
  a.game.title.localeCompare(b.game.title)
);
```

Enchaîner deux appels à `sort` est une erreur : le second écrase l'ordre du premier.

## Sortie

`rankGames(games: Game[]): RankedGame[]` renvoie les jeux classables triés, avec :

- `finalScore` : le score calculé ;
- `position` : 1, 2, 3… dans l'ordre obtenu.

Les jeux non classables sont **ignorés** : ils n'apparaissent pas dans le résultat.
`rankGames` est une fonction pure : même entrée, même sortie, entrée jamais modifiée.

## Affichage des jeux terminés

Dans la vue Classement, un interrupteur « Afficher les terminés » (masqués par défaut) ajoute
les jeux terminés et abandonnés **après** les jeux classés, sans position, dans une section
séparée. Ils ne décalent jamais les positions des jeux classés.

## Position dans une vue filtrée

Quand des filtres sont actifs, la vue affiche aussi la position du jeu **dans la liste
filtrée** (la colonne « Classement temps réel » de l'Excel), en plus de sa position globale.
C'est un calcul d'affichage : le classement lui-même ne change pas.

## Emplacement

- Calcul : `src/domain/services/ranking.service.ts`, nulle part ailleurs. La renumérotation des
  `manualRank` (qui ne calcule pas le classement) vit dans `rankOrder.service.ts`, avec la même
  exigence de couverture. L'interface ne refait
  jamais le calcul.
- Tests : `src/tests/domain/ranking.spec.ts`. Couverture de 100 % imposée par
  `vitest.config.ts` (`npm run test:coverage`).

## Cas à couvrir par les tests

| Scénario | Attendu |
|---|---|
| Tri par score | Score le plus bas en premier |
| Score égal, possession différente | Possédé en premier |
| Score et possession égaux | Ordre alphabétique |
| Jeux terminés ou abandonnés en entrée | Absents du résultat |
| Jeu classable sans `manualRank` | `ValidationError` |
| Liste vide | Résultat vide |
| Un seul jeu | Position 1 |
| Entrée | Jamais modifiée |
