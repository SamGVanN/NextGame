# Phase 03 — Application Use Cases

## Contexte

Le domaine est complet (Phase 01) et la persistance est opérationnelle (Phase 02).
Cette phase construit la couche applicative : les use cases qui orchestrent le domaine et les repositories.

**Branche :** `phase/03-use-cases`
**Dépend de :** Phase 02 mergée sur `main`

---

## Objectif

Implémenter tous les use cases principaux. Chaque use case reçoit ses dépendances par injection (ports), sans aucun import concret de SQLite ou d'API.

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/architecture.md`
- `docs/ranking-rules.md`

---

## Règle absolue

> Les use cases ne contiennent **aucune logique métier**. Ils orchestrent.
> La logique de ranking reste dans `src/domain/services/ranking.service.ts`.

---

## Livrables attendus

### DTOs

```
src/application/dto/
├── AddGameDTO.ts
├── UpdateGameDTO.ts
└── ReorderGamesDTO.ts
```

```ts
// AddGameDTO.ts
export interface AddGameDTO {
  title: string
  owned: boolean
  platform: string
  genres: string[]
  notes?: string
}

// UpdateGameDTO.ts
export interface UpdateGameDTO {
  id: string
  title?: string
  owned?: boolean
  platform?: string
  genres?: string[]
  metascore?: number | null
  hltbMain?: number | null
  hltbCompletionist?: number | null
  notes?: string
}

// ReorderGamesDTO.ts
export interface ReorderGamesDTO {
  owned: boolean       // Quelle liste est réordonnée
  orderedIds: string[] // IDs dans le nouvel ordre
}
```

### Use Cases

```
src/application/use-cases/
├── AddGameUseCase.ts
├── UpdateGameUseCase.ts
├── DeleteGameUseCase.ts
├── ReorderGamesUseCase.ts
├── CalculateRankingUseCase.ts
├── GetAllGamesUseCase.ts
└── FilterGamesUseCase.ts
```

#### `AddGameUseCase`

- Valider le DTO avec Zod
- Déterminer `manualRank` : dernier de la liste owned/unowned + 1
- Créer l'entité `Game` via `createGame()`
- Persister via `GameRepository.save()`
- Retourner le `Game` créé

#### `UpdateGameUseCase`

- Valider le DTO avec Zod
- Récupérer le jeu existant (lancer `NotFoundError` si absent)
- Merger les champs modifiés
- Mettre à jour `updatedAt`
- Persister via `GameRepository.save()`

#### `DeleteGameUseCase`

- Vérifier que le jeu existe
- Supprimer via `GameRepository.delete()`
- **Renuméroter** les `manualRank` de la liste concernée (sans trous)

#### `ReorderGamesUseCase`

- Recevoir `orderedIds` dans le nouvel ordre
- Réassigner `manualRank` : index + 1 pour chaque jeu
- Persister via `GameRepository.saveAll()`

#### `CalculateRankingUseCase`

- Récupérer tous les jeux via `GameRepository.findAll()`
- Appeler `rankGames()` du service domaine
- Retourner `RankedGame[]`

#### `GetAllGamesUseCase`

- Récupérer tous les jeux
- Retourner `GameList` (séparé en `owned[]` et `unowned[]`, trié par `manualRank`)

#### `FilterGamesUseCase`

```ts
export interface FilterOptions {
  owned?: boolean
  genres?: string[]
  platforms?: string[]
  searchQuery?: string
}
```

- Filtrer en mémoire après `findAll()`
- Respecter l'ordre `manualRank` après filtrage

### `src/shared/utils/errors.ts` (compléter)

```ts
export class NotFoundError extends DomainError {
  constructor(entity: string, id: string) {
    super(`${entity} with id ${id} not found`)
  }
}
```

---

## Tests attendus

### `src/tests/application/`

Utiliser des **mocks** des ports (pas de vraie DB) :

```ts
// Helper de test
function createMockRepository(initialGames: Game[] = []): GameRepository {
  let store = [...initialGames]
  return {
    findAll: async () => store,
    findById: async (id) => store.find(g => g.id === id) ?? null,
    findByOwned: async (owned) => store.filter(g => g.owned === owned),
    save: async (game) => { store = [...store.filter(g => g.id !== game.id), game] },
    saveAll: async (games) => { store = games },
    delete: async (id) => { store = store.filter(g => g.id !== id) },
    deleteAll: async () => { store = [] },
  }
}
```

Couvrir pour chaque use case :

| Use Case | Cas à tester |
|----------|-------------|
| `AddGameUseCase` | Jeu créé avec bon manualRank, DTO invalide rejette |
| `UpdateGameUseCase` | Champs mergés, NotFoundError si absent |
| `DeleteGameUseCase` | Jeu supprimé, renumérotation correcte |
| `ReorderGamesUseCase` | manualRank réassignés selon ordre |
| `CalculateRankingUseCase` | Délègue à `rankGames()`, ordre correct |
| `GetAllGamesUseCase` | Séparation owned/unowned, tri par manualRank |
| `FilterGamesUseCase` | Filtre par genre, platform, owned, searchQuery |

---

## Critères d'acceptation

- [ ] `npm run test` passe (toutes les phases)
- [ ] `npm run typecheck` passe
- [ ] Chaque use case reçoit ses dépendances par constructeur (injection)
- [ ] Aucun import concret SQLite ou API dans `application/`
- [ ] Validation Zod sur tous les DTOs d'entrée
- [ ] `ReorderGamesUseCase` renuméroté sans trous (1, 2, 3… pas 1, 3, 5)

---

## Ce qui n'est PAS dans cette phase

- Aucune UI
- Aucune API externe
- Aucun backup/export
- Aucune intégration Tauri
