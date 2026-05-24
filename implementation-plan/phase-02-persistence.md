# Phase 02 — Persistence Layer

## Contexte

Le domaine métier est complet et testé (Phase 01 mergée).
Cette phase implémente la persistance locale : schéma SQLite via Drizzle ORM et le repository `SQLiteGameRepository`.

**Branche :** `phase/02-persistence`
**Dépend de :** Phase 01 mergée sur `main`

---

## Objectif

Implémenter `GameRepository` avec SQLite + Drizzle. Les use cases n'existent pas encore — on teste le repository directement.

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/domain-model.md`
- `docs/architecture.md`

---

## Choix technique : accès SQLite

Utiliser **`better-sqlite3`** via un plugin Tauri ou directement en Node (pour les tests).

Pour Tauri, utiliser `tauri-plugin-sql` ou appeler `better-sqlite3` côté Node via les commandes Tauri selon la version du projet.

> Prioriser la testabilité : le repository doit pouvoir être testé avec une DB en mémoire (`:memory:`).

---

## Livrables attendus

### `src/infrastructure/database/sqlite/schema.ts`

Schéma Drizzle aligné sur `Game` domain entity :

```ts
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'

export const games = sqliteTable('games', {
  id:                  text('id').primaryKey(),
  title:               text('title').notNull(),
  owned:               integer('owned', { mode: 'boolean' }).notNull().default(false),
  manualRank:          integer('manual_rank').notNull(),
  platform:            text('platform').notNull().default(''),
  genres:              text('genres').notNull().default('[]'),  // JSON array
  metascore:           integer('metascore'),
  hltbMain:            integer('hltb_main'),
  hltbCompletionist:   integer('hltb_completionist'),
  notes:               text('notes').notNull().default(''),
  createdAt:           text('created_at').notNull(),
  updatedAt:           text('updated_at').notNull(),
})
```

### `src/infrastructure/database/migrations/`

Générer la migration initiale via Drizzle Kit :

```bash
npx drizzle-kit generate
```

### `src/infrastructure/database/repositories/SQLiteGameRepository.ts`

Implémenter l'interface `GameRepository` :

```ts
import type { GameRepository } from '../../../domain/ports/GameRepository'
import type { Game } from '../../../domain/entities/Game'

export class SQLiteGameRepository implements GameRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  async findAll(): Promise<Game[]> { ... }
  async findById(id: string): Promise<Game | null> { ... }
  async findByOwned(owned: boolean): Promise<Game[]> { ... }
  async save(game: Game): Promise<void> { ... }
  async saveAll(games: Game[]): Promise<void> { ... }
  async delete(id: string): Promise<void> { ... }
  async deleteAll(): Promise<void> { ... }
}
```

Mapping obligatoire entre DB row et domain `Game` :
- `genres` : `JSON.parse()` à la lecture, `JSON.stringify()` à l'écriture
- `owned` : `0/1` SQLite ↔ `boolean` domaine
- `createdAt` / `updatedAt` : ISO string SQLite ↔ `Date` domaine

### `src/infrastructure/database/sqlite/connection.ts`

Factory pour créer la connexion SQLite :

```ts
export function createDatabase(dbPath: string): DrizzleDatabase {
  // Utiliser better-sqlite3 ou tauri-plugin-sql selon le contexte
  // dbPath = ':memory:' pour les tests
}
```

### `drizzle.config.ts`

```ts
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/infrastructure/database/sqlite/schema.ts',
  out: './src/infrastructure/database/migrations',
  dialect: 'sqlite',
})
```

---

## Tests attendus

### `src/tests/infrastructure/SQLiteGameRepository.spec.ts`

Utiliser une DB `:memory:` pour chaque test (isolation totale).

Couvrir :

| Cas | Comportement attendu |
|-----|---------------------|
| `save()` puis `findById()` | Retourne le même jeu |
| `save()` puis `findAll()` | Liste contient le jeu |
| `findByOwned(true)` | Retourne uniquement les jeux owned |
| `findByOwned(false)` | Retourne uniquement les jeux non owned |
| `delete()` | Le jeu n'existe plus |
| `saveAll()` | Tous les jeux sont persistés |
| `deleteAll()` | La base est vide |
| Mapping `genres` JSON | Array correctement sérialisé / désérialisé |
| Mapping `owned` boolean | `true`/`false` persisté et récupéré correctement |
| Mapping `Date` | ISO string correctement converti en Date |
| `findById()` inexistant | Retourne `null` |

---

## Critères d'acceptation

- [ ] `npm run test` passe avec tous les tests verts (y compris Phase 01)
- [ ] `npm run typecheck` passe sans erreur
- [ ] `SQLiteGameRepository` implémente **toutes** les méthodes de `GameRepository`
- [ ] Aucun type `any` dans les mappers
- [ ] Tests avec DB `:memory:` uniquement (pas de fichier `.db` commité)
- [ ] La migration initiale est générée et présente dans `migrations/`

---

## Ce qui n'est PAS dans cette phase

- Aucun use case applicatif
- Aucune UI
- Aucune API externe
- Aucune intégration Tauri command
