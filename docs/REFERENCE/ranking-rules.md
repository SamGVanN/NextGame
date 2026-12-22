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

## Colonnes du tableau

- **#** : la place de la ligne dans le tableau tel qu'il est affiché, filtré et trié. Dans
  l'ordre du classement avec des filtres actifs, c'est la position du jeu **dans la liste
  filtrée** (la colonne « Classement temps réel » de l'Excel). Ce n'est pas une colonne de tri.
- **Rank** : la `position` du jeu dans le classement entier. Elle ne dépend ni des filtres ni
  du tri. Le `manualRank`, propre à chaque liste (deux jeux peuvent avoir le rang 1), ne
  s'affiche pas ici : il se règle dans la page Lists.
- **Owned** : une icône, coche si le jeu est possédé, croix s'il est dans la liste de souhaits.

Ordre : #, Rank, titre, Owned, Metascore, Main, Main + Extra. Les deux numéros sont côte à côte
pour se lire ensemble (« 3e affiché, 5e du classement »). Le tableau des jeux terminés n'a ni #
ni Rank.

Le # est un calcul d'affichage : le classement lui-même ne change pas. `filterGames` ne
calcule pas de position filtrée : c'est la place de la ligne, donnée par l'affichage.

## Tri d'affichage

Issue #7. Un clic sur l'en-tête d'une colonne du tableau trie la vue par cette colonne, pour
regarder les jeux autrement (meilleur Metascore d'abord, plus court d'abord…). **Le classement
ne change pas** : ni `manualRank`, ni `position` (la colonne Rank). Seul le # suit l'affichage. C'est un
calcul d'affichage, comme les filtres : `sortRanking`
(`src/application/services/sortRanking.service.ts`), appliqué à la sortie de `filterGames`.

- Colonnes triables : Rank (l'ordre du classement, par défaut), titre, Owned, Metascore,
  Main, Main + Extra.
- Premier clic : le Metascore du meilleur au moins bon, les autres colonnes du plus petit au
  plus grand (plus court, A à Z, possédés d'abord). Un second clic inverse. Un clic sur
  Rank revient toujours à l'ordre du classement.
- Un jeu sans valeur (pas de Metascore, durée inconnue) vient **toujours en dernier**, dans les
  deux sens. À valeur égale, l'ordre du classement est gardé : le résultat est déterministe.
- Le tri s'applique aussi à la section des jeux terminés (sinon triés par titre). Un jeu
  terminé n'a ni # ni rang : trié par rang, la section garde l'ordre des titres.
- **Le podium suit ce qui garde l'ordre du classement, pas le reste.** Il répond à « que
  jouer ensuite ? » : les trois premiers selon le classement, parmi les jeux considérés. Un
  filtre réduit ces jeux sans changer l'ordre : le podium le suit, et une légende sous lui le
  dit (« Your top 3 among the filtered games »), avec la place de chaque jeu dans le
  classement entier. Un tri remplace l'ordre du classement par un autre critère : le podium ne
  le suit pas (décision du propriétaire, 2026-12-22).
- Tant que la vue n'est pas dans l'ordre du classement, un bandeau au-dessus du tableau dit par
  quelle colonne elle est triée, que le classement et le podium n'ont pas changé, combien de
  jeux n'ont pas la valeur (Metascore, durées), et offre un bouton de retour à l'ordre du
  classement.
- Le tri dure le temps de la session, comme les filtres ; l'application démarre dans l'ordre
  du classement.

## Emplacement

- Calcul : `src/domain/services/ranking.service.ts`, nulle part ailleurs. La renumérotation des
  `manualRank` (qui ne calcule pas le classement) vit dans `rankOrder.service.ts`, avec la même
  exigence de couverture. L'interface ne refait
  jamais le calcul. Le tri d'affichage (`sortRanking.service.ts`) ne calcule pas le classement
  non plus : il réordonne la vue sans toucher aux positions.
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
