# Phase 01 — Domain Layer

## Contexte

Le projet Tauri + SvelteKit est initialisé (Phase 00 mergée).
Cette phase construit le **cœur du projet** : le domaine métier en TypeScript pur, sans aucune dépendance externe.

**Branche :** `phase/01-domain`
**Dépend de :** Phase 00 mergée sur `main`

---

## Objectif

Disposer d'un domaine complet, testé, et indépendant de toute technologie :
entités, value objects, service de ranking, et ports (interfaces).

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/domain-model.md`
- `docs/ranking-rules.md`
- `docs/architecture.md`

---

## Règle absolue

> Le dossier `src/domain/` ne doit contenir **aucun import** en dehors de `src/domain/` et `src/shared/`.
> Pas de SQLite. Pas de Tauri. Pas de Svelte. Pas de `fetch`.

---

## Livrables attendus

### `src/domain/entities/Game.ts`

```ts
export interface Game {
  id: string
  title: string
  owned: boolean
  manualRank: number
  platform: string
  genres: string[]
  metascore: number | null
  hltbMain: number | null           // minutes
  hltbCompletionist: number | null  // minutes
  notes: string
  createdAt: Date
  updatedAt: Date
}

export function createGame(params: Omit<Game, 'id' | 'createdAt' | 'updatedAt'>): Game {
  // génère un id (crypto.randomUUID())
  // valide manualRank >= 1
  // initialise createdAt et updatedAt à now
}
```

### `src/domain/value-objects/ManualRank.ts`

Branded type avec validation : entier positif ≥ 1.

```ts
export type ManualRank = number & { readonly __brand: 'ManualRank' }
export function createManualRank(value: number): ManualRank { ... }
export function isValidManualRank(value: number): boolean { ... }
```

### `src/domain/value-objects/Metascore.ts`

Branded type : entier 0–100 ou null.

### `src/domain/value-objects/HLTBDuration.ts`

Branded type : entier positif en minutes ou null.

### `src/domain/types/index.ts`

```ts
export interface RankedGame {
  game: Game
  finalScore: number
}

export interface GameList {
  owned: Game[]
  unowned: Game[]
}

export type SortMode = 'finalRank' | 'manualRank' | 'metascore' | 'hltbMain' | 'hltbCompletionist'

export type SortDirection = 'asc' | 'desc'
```

### `src/domain/services/ranking.service.ts`

Implémenter exactement :

```ts
export function calculateFinalScore(game: Game): number {
  return game.manualRank * (game.owned ? 1 : 2)
}

export function rankGames(games: Game[]): RankedGame[] {
  return games
    .map(game => ({ game, finalScore: calculateFinalScore(game) }))
    .sort((a, b) => {
      if (a.finalScore !== b.finalScore) return a.finalScore - b.finalScore
      if (a.game.owned !== b.game.owned) return a.game.owned ? -1 : 1
      return a.game.title.localeCompare(b.game.title)
    })
}

export function sortGames(games: Game[], mode: SortMode, direction: SortDirection): Game[] {
  // Tri alternatif pour la vue (ne modifie pas manualRank)
  // Gérer les valeurs null : les mettre en dernier
}
```

### `src/domain/ports/GameRepository.ts`

```ts
export interface GameRepository {
  findAll(): Promise<Game[]>
  findById(id: string): Promise<Game | null>
  findByOwned(owned: boolean): Promise<Game[]>
  save(game: Game): Promise<void>
  saveAll(games: Game[]): Promise<void>
  delete(id: string): Promise<void>
  deleteAll(): Promise<void>
}
```

### `src/domain/ports/GameMetadataProvider.ts`

```ts
export interface GameMetadata {
  title: string
  platform?: string
  genres?: string[]
  metascore?: number
  releaseYear?: number
  coverUrl?: string
  description?: string
  externalId?: string
  source: string
}

export interface GameMetadataProvider {
  readonly name: string
  search(title: string): Promise<GameMetadata[]>
  getById(externalId: string): Promise<GameMetadata | null>
}
```

### `src/domain/ports/HLTBProvider.ts`

```ts
export interface HLTBData {
  title: string
  mainStory: number | null
  mainExtra: number | null
  completionist: number | null
}

export interface HLTBProvider {
  search(title: string): Promise<HLTBData[]>
}
```

### `src/domain/ports/BackupService.ts`

```ts
export interface BackupFile {
  path: string
  createdAt: Date
  gameCount: number
}

export interface BackupService {
  export(games: Game[]): Promise<string>
  import(filePath: string): Promise<Game[]>
  listBackups(): Promise<BackupFile[]>
}
```

### `src/shared/utils/errors.ts`

```ts
export class DomainError extends Error { ... }
export class ValidationError extends DomainError { ... }
export class ProviderUnavailableError extends Error { ... }
```

---

## Tests attendus

### `src/tests/domain/ranking.spec.ts`

Couvrir **tous** les cas suivants :

| Cas | Comportement attendu |
|-----|---------------------|
| Liste vide | Retourne `[]` |
| Un seul jeu | Retourne ce jeu avec son score |
| Owned prioritaire sur unowned à score égal | Owned en index 0 |
| Score différents | Ordre croissant par score |
| manualRank=1 owned=true | finalScore = 1 |
| manualRank=1 owned=false | finalScore = 2 |
| Tie-breaker alphabétique | Tri par titre si tout égal |
| Tous owned | Tri par manualRank |
| Tous unowned | Tri par manualRank × 2 |

### `src/tests/domain/game.spec.ts`

- `createGame()` génère bien un id
- `createGame()` avec manualRank = 0 lance une erreur
- `createGame()` avec manualRank négatif lance une erreur

### `src/tests/domain/value-objects.spec.ts`

- Validation des branded types

---

## Critères d'acceptation

- [ ] `npm run test` passe avec tous les tests verts
- [ ] `npm run typecheck` passe sans erreur
- [ ] Aucun import extérieur à `src/domain/` et `src/shared/` dans le dossier `domain/`
- [ ] Les ports sont des interfaces uniquement (pas d'implémentation)
- [ ] `rankGames()` couvre tous les cas documentés dans `docs/ranking-rules.md`

---

## Ce qui n'est PAS dans cette phase

- Aucune implémentation SQLite
- Aucun appel API
- Aucune UI
- Aucune intégration Tauri
