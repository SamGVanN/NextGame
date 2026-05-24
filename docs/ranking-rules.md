# Règles de classement — NextGame

> C'est le **vrai cœur du projet**. Ce fichier documente l'algorithme de ranking de façon isolée et testable.

---

## Principe général

L'utilisateur trie manuellement deux listes séparées :
1. **Jeux possédés** — classés de 1 à N (1 = le plus prioritaire)
2. **Jeux non possédés** — classés de 1 à M (1 = le plus prioritaire)

Un **classement final combiné** est calculé automatiquement à partir de ces deux listes.

---

## Formule de classement final

```ts
finalScore = manualRank * weight

// where:
weight = owned ? 1 : 2
```

**Interprétation :**
- Un jeu possédé en position 1 → score `1 * 1 = 1`
- Un jeu non possédé en position 1 → score `1 * 2 = 2`
- Un jeu possédé en position 3 → score `3 * 1 = 3`
- Un jeu non possédé en position 2 → score `2 * 2 = 4`

Plus le score est **bas**, plus le jeu est **prioritaire**.

---

## Tie-breaker (égalité de score)

En cas d'égalité de `finalScore`, le **jeu possédé est prioritaire**.

```ts
// Exemple : score = 2
// Jeu possédé en position 2  → finalScore = 2 * 1 = 2
// Jeu non possédé en position 1 → finalScore = 1 * 2 = 2
// → Le jeu possédé passe en premier
```

---

## Implémentation de référence

```ts
// domain/services/ranking.service.ts

interface RankedGame {
  game: Game
  finalScore: number
}

function calculateFinalScore(game: Game): number {
  const weight = game.owned ? 1 : 2
  return game.manualRank * weight
}

function rankGames(games: Game[]): RankedGame[] {
  return games
    .map(game => ({
      game,
      finalScore: calculateFinalScore(game),
    }))
    .sort((a, b) => {
      if (a.finalScore !== b.finalScore) {
        return a.finalScore - b.finalScore  // Score le plus bas = plus prioritaire
      }
      // Tie-breaker : owned avant unowned
      if (a.game.owned !== b.game.owned) {
        return a.game.owned ? -1 : 1
      }
      // Tie-breaker final : ordre alphabétique (stable)
      return a.game.title.localeCompare(b.game.title)
    })
}
```

---

## Cas limites à tester

| Scénario | Comportement attendu |
|----------|----------------------|
| Score identique, owned vs unowned | Owned en premier |
| Score identique, même owned status | Tri alphabétique par titre |
| Liste vide | Retourner `[]` |
| Un seul jeu | Retourner `[{ game, finalScore }]` |
| manualRank = 1, owned = true | finalScore = 1 (meilleur possible) |
| manualRank = 100, owned = false | finalScore = 200 |
| Tous non possédés | Classement par manualRank × 2 |
| Tous possédés | Classement par manualRank |

---

## Spécification testable (Vitest)

```ts
// tests/domain/ranking.spec.ts

describe('rankGames', () => {
  it('doit trier par finalScore croissant', () => {
    const games = [
      makeGame({ manualRank: 3, owned: true }),   // score 3
      makeGame({ manualRank: 1, owned: true }),   // score 1
    ]
    const result = rankGames(games)
    expect(result[0].finalScore).toBe(1)
    expect(result[1].finalScore).toBe(3)
  })

  it('en cas d\'égalité, owned passe avant unowned', () => {
    const owned = makeGame({ manualRank: 2, owned: true })    // score 2
    const unowned = makeGame({ manualRank: 1, owned: false }) // score 2
    const result = rankGames([unowned, owned])
    expect(result[0].game.owned).toBe(true)
  })

  it('retourne tableau vide si aucun jeu', () => {
    expect(rankGames([])).toEqual([])
  })
})
```

---

## Modes de tri alternatifs (UI)

La vue classement final offre une **dropdown** pour choisir l'axe de tri :

| Mode | Champ trié | Ordre |
|------|-----------|-------|
| Classement final | `finalScore` | Croissant |
| Classement manuel | `manualRank` | Croissant |
| Metascore | `metascore` | Décroissant |
| Durée (main) | `hltbMain` | Croissant ou décroissant |
| Durée (completionist) | `hltbCompletionist` | Croissant ou décroissant |

> Ces tris alternatifs sont des **vues** uniquement. Ils ne modifient pas le `manualRank` stocké en base.

---

## Philosophie

> Ce fichier + le service `ranking.service.ts` + ses tests sont **la valeur centrale du projet**.
> Toute modification des règles de ranking doit passer par une mise à jour de ce fichier ET de ses tests.
