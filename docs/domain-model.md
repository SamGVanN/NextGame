# Modèle de domaine — NextGame

## Vue d'ensemble

Le domaine représente la réalité métier de l'application : gérer et prioriser des jeux vidéo.

Il est **indépendant** de toute technologie (pas de SQLite, pas de Tauri, pas de Svelte).

---

## Entité principale : `Game`

```ts
interface Game {
  id: string                  // UUID généré localement
  title: string               // Nom du jeu
  owned: boolean              // Possédé ou non
  manualRank: number          // Classement attribué manuellement (1 = plus prioritaire)
  platform: string            // Console / PC (ex: "PC", "PS5", "Switch")
  genres: string[]            // Liste de genres (un jeu peut avoir plusieurs genres)
  metascore: number | null    // Note Metacritic (0–100), peut être absente
  hltbMain: number | null     // Durée main story en minutes (HLTB)
  hltbCompletionist: number | null  // Durée completionist en minutes (HLTB)
  notes: string               // Notes personnelles libres
  createdAt: Date
  updatedAt: Date
}
```

> **Note sur les genres** : Un jeu peut appartenir à plusieurs genres (ex: "Simulation" + "Gestion", "Aventure" + "Horreur"). `genres` est un tableau pour permettre le filtrage individuel par genre.

---

## Value Objects

Value objects représentent des concepts métier avec des règles de validation.

### `ManualRank`

```ts
// Invariant : entier positif ≥ 1
type ManualRank = number & { readonly __brand: 'ManualRank' }

function createManualRank(value: number): ManualRank {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error('ManualRank must be a positive integer >= 1')
  }
  return value as ManualRank
}
```

### `Metascore`

```ts
// Invariant : entier entre 0 et 100 inclus, ou null (absent)
type Metascore = number & { readonly __brand: 'Metascore' }
```

### `HLTBDuration`

```ts
// Invariant : entier positif en minutes, ou null (absent)
type HLTBDuration = number & { readonly __brand: 'HLTBDuration' }
```

---

## Listes de jeux

```ts
interface GameList {
  owned: Game[]       // Jeux possédés, ordonnés par manualRank
  unowned: Game[]     // Jeux non possédés, ordonnés par manualRank
}
```

Les deux listes sont indépendantes pour le tri manuel (drag & drop séparé).

---

## Schéma SQLite (via Drizzle ORM)

```sql
CREATE TABLE games (
  id                   TEXT PRIMARY KEY,
  title                TEXT NOT NULL,
  owned                INTEGER NOT NULL DEFAULT 0,   -- boolean: 0/1
  manual_rank          INTEGER NOT NULL,
  platform             TEXT NOT NULL DEFAULT '',
  genres               TEXT NOT NULL DEFAULT '[]',   -- JSON array sérialisé
  metascore            INTEGER,                      -- NULL si absent
  hltb_main            INTEGER,                      -- NULL si absent (minutes)
  hltb_completionist   INTEGER,                      -- NULL si absent (minutes)
  notes                TEXT NOT NULL DEFAULT '',
  created_at           TEXT NOT NULL,                -- ISO 8601
  updated_at           TEXT NOT NULL                 -- ISO 8601
);
```

> `genres` est stocké en JSON sérialisé (`'["RPG","Action"]'`) pour rester simple sans table de jointure.

---

## Port : `GameRepository`

Interface que les repositories SQLite devront implémenter.

```ts
interface GameRepository {
  findAll(): Promise<Game[]>
  findById(id: string): Promise<Game | null>
  findByOwned(owned: boolean): Promise<Game[]>
  save(game: Game): Promise<void>
  saveAll(games: Game[]): Promise<void>   // Pour les réordonnements en masse
  delete(id: string): Promise<void>
  deleteAll(): Promise<void>              // Pour les imports complets
}
```

---

## Évolution prévue

| Champ | Statut | Notes |
|-------|--------|-------|
| `genres: string[]` | ✅ Actuel | Array JSON, filtrable |
| `platform` | ✅ Actuel | Texte libre pour commencer |
| `releaseYear` | 🔜 Futur | Ajouter via migration |
| `coverImageUrl` | 🔜 Futur | Cache local d'images |
| `externalIds` | 🔜 Futur | IGDB id, RAWG id, etc. |
