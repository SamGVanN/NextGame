# PRD — Phase 02 : Persistence Layer

## 📌 Résumé

Implémenter la couche **infrastructure/database** avec SQLite + Drizzle ORM pour la persistance des jeux. Créer le schéma de base de données, les migrations, et le repository concret qui implémente le port `GameRepository`.

---

## 🎯 Contexte

**Problème** : La couche domaine (Phase 01) définit les entités et les ports, mais il n'y a pas encore de moyen de persister les données. Sans persistance, l'application ne peut pas sauvegarder les jeux entre les sessions.

**Phase précédente** : Phase 01 a défini `Game` et `GameRepository` (port).

**Objectif** : Créer une implémentation concrète de `GameRepository` utilisant SQLite via Drizzle ORM, avec :
- Un schéma de base de données typé
- Un système de migrations
- Un repository qui implémente toutes les méthodes du port

**Règle absolue** : Le repository doit **uniquement** gérer la persistance. Aucune logique métier ne doit être ajoutée ici.

---

## ✅ In Scope

### Schéma de Base de Données
- [ ] `src/infrastructure/database/schema.ts` — Définition Drizzle du schéma
  ```typescript
  // Exemple de structure attendue
  import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
  
  export const games = sqliteTable('games', {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    owned: integer('owned', { mode: 'boolean' }).notNull(),
    manualRank: integer('manualRank').notNull(),
    platform: text('platform'),
    genres: text('genres', { mode: 'json' }).$type<string[]>(),
    metascore: integer('metascore'),
    hltbMain: integer('hltbMain'),
    hltbCompletionist: integer('hltbCompletionist'),
    notes: text('notes'),
    createdAt: integer('createdAt', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull(),
  });
  ```

### Migrations
- [ ] `src/infrastructure/database/migrations/` — Dossier pour les migrations Drizzle
- [ ] `0000_initial_schema.sql` — Première migration (création de la table games)
- [ ] Configuration de Drizzle pour générer/automatiser les migrations

### Repository SQLITe
- [ ] `src/infrastructure/database/repositories/SQLiteGameRepository.ts`
  - Implémente `GameRepository` (port depuis domain/ports/)
  - Utilise Drizzle ORM pour les requêtes
  - Gère la connexion SQLite (fichier local dans `appDataDir` Tauri)
  
  ```typescript
  export class SQLiteGameRepository implements GameRepository {
    constructor(private db: BetterSqlite3Database) {}
    
    async findAll(): Promise<Game[]> { ... }
    async findById(id: string): Promise<Game | null> { ... }
    async findByOwned(owned: boolean): Promise<Game[]> { ... }
    async save(game: Game): Promise<void> { ... }
    async saveAll(games: Game[]): Promise<void> { ... }
    async delete(id: string): Promise<void> { ... }
    async deleteAll(): Promise<void> { ... }
  }
  ```

### Configuration Database
- [ ] `src/infrastructure/database/index.ts` — Point d'entrée pour la DB
  - Exporte une instance unique de `BetterSqlite3Database`
  - Gère l'initialisation de la connexion
  - Applique les migrations au démarrage

- [ ] `src/infrastructure/database/db.ts` — Fichier de connexion
  ```typescript
  import { drizzle } from 'drizzle-orm/better-sqlite3';
  import Database from 'better-sqlite3';
  import { games } from './schema';
  
  const sqlite = new Database('path/to/database.sqlite');
  export const db = drizzle(sqlite, { schema: { games } });
  ```

### Intégration Tauri
- [ ] Configuration de la base de données dans `appDataDir` Tauri
  - Utiliser `@tauri-apps/api/path` pour obtenir le chemin :
    ```typescript
    import { appDataDir } from '@tauri-apps/api/path';
    const dbPath = await appDataDir() + 'nextgame.sqlite';
    ```
  - Créer le fichier si inexistant

### Factory de Repository
- [ ] `src/infrastructure/database/repositories/index.ts` — Export du repository
  ```typescript
  export function createGameRepository(): GameRepository {
    return new SQLiteGameRepository(db);
  }
  ```

---

## ❌ Out of Scope

- [ ] Aucune logique métier dans le repository
- [ ] Aucune validation des données (c'est le rôle du domaine)
- [ ] Aucune gestion des backups (Phase 04)
- [ ] Aucune API externe
- [ ] Aucune UI
- [ ] Aucune gestion des erreurs réseau (SQLite est local)
- [ ] Aucune optimisation de performance (pas de cache, pas d'index complexe)

---

## 👥 Personas / Users

| Persona | Besoin | Impact |
|---------|--------|--------|
| **Développeur** | Pouvoir sauvegarder et récupérer les jeux | Critical |
| **Utilisateur Final** | Avoir ses données persister entre les sessions | Critical |

---

## 🔄 User Flows

*Aucun flow utilisateur direct pour cette phase (couche infrastructure interne).*

**Flow Technique** :
```
1. Application démarre
2. SQLiteGameRepository s'initialise
3. Drizzle applique les migrations si nécessaire
4. Base de données SQLite est prête dans appDataDir
5. Use cases appellent findAll(), save(), etc.
```

---

## 🏗️ Data Model

### Table `games` (SQLite)
| Colonne | Type SQLite | Type TypeScript | Nullable | Default |
|---------|-------------|----------------|----------|---------|
| id | TEXT | string | ❌ | - |
| title | TEXT | string | ❌ | - |
| owned | INTEGER | boolean | ❌ | - |
| manualRank | INTEGER | number | ❌ | - |
| platform | TEXT | string | ✅ | NULL |
| genres | TEXT | string[] | ✅ | NULL |
| metascore | INTEGER | number | ✅ | NULL |
| hltbMain | INTEGER | number | ✅ | NULL |
| hltbCompletionist | INTEGER | number | ✅ | NULL |
| notes | TEXT | string | ✅ | NULL |
| createdAt | INTEGER | Date | ❌ | CURRENT_TIMESTAMP |
| updatedAt | INTEGER | Date | ❌ | CURRENT_TIMESTAMP |

**Note** : `genres` est stocké comme JSON string dans SQLite (Drizzle gère la sérialisation/désérialisation).

---

## 🔌 Intégrations Externes

| Librairie | Usage | Version |
|-----------|-------|---------|
| `drizzle-orm` | ORM pour SQLite | Latest |
| `better-sqlite3` | Driver SQLite | Latest |
| `@tauri-apps/api` | Accès à appDataDir | Latest |

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] Sauvegarder un jeu avec `save()` le persiste dans la base
- [ ] `findAll()` retourne tous les jeux sauvegardés
- [ ] `findById()` retourne le bon jeu ou null
- [ ] `findByOwned()` filtre correctement par statut
- [ ] `delete()` supprime le jeu de la base
- [ ] `deleteAll()` vide la table
- [ ] Les données survivent à un redémarrage de l'application

### Technique
- [ ] Le schéma Drizzle correspond exactement à l'entité `Game` du domaine
- [ ] Aucune logique métier dans le repository
- [ ] Le repository implémente **toutes** les méthodes de `GameRepository`
- [ ] La base de données est stockée dans `appDataDir` Tauri
- [ ] Les migrations sont appliquées automatiquement au démarrage

### Tests
- [ ] `src/tests/infrastructure/SQLiteGameRepository.spec.ts`
  - Tests avec une base SQLite **in-memory** (`:memory:`)
  - Couvrir toutes les méthodes du repository
  - Utiliser `better-sqlite3` en mémoire pour les tests

### Performance
- [ ] `findAll()` retourne en < 100ms pour 1000 jeux
- [ ] `save()` est atomique (pas de corruption possible)

---

## ⚠️ Contraintes Techniques

- **Ne pas stocker** de données sensibles dans la base (les clés API seront gérées séparément)
- **Ne pas utiliser** de `SELECT *` — toujours spécifier les colonnes
- **Utiliser les transactions** pour les opérations qui modifient plusieurs jeux (ex: `saveAll`)
- **Gérer les erreurs** : Lancer des erreurs claires en cas de problème SQLite
- **Ne pas exposer** la connexion DB en dehors du repository

---

## 📅 Planning & Dépendances

### Dépendances
- ✅ **Phase 00** (Bootstrap) — structure du projet
- ✅ **Phase 01** (Domain Layer) — entités et ports définis

### Bloque
- ✅ **Phase 03** (Application Use Cases) — a besoin du repository concret
- ✅ **Phase 04** (Backup & Export) — a besoin d'accéder aux données

### Parallélisation
- ❌ **Non parallélisable** avec Phase 01 (domain est prerequisite)
- ❌ **Non parallélisable** avec Phase 03 (use cases dépendent du repository)
- ✅ **Peut être parallélisée** avec : Aucune autre phase dans ce groupe

### Estimation
- **Complexité** : Moyenne (Drizzle + SQLite setup)
- **Temps estimé** : 4-8 heures (selon familiarité avec Drizzle)
- **Nombre de commits** : 6-10
- **Priorité des tests** : Élevée (100% couverture pour le repository)

---

## 📚 Références

- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Better SQLite3 Documentation](https://github.com/WiseLibs/better-sqlite3)
- `.ia/architecture.md` — Structure des couches
- `.ia/development.md` — Workflow de développement
- `docs/REFERENCE/domain-model.md` — Entité Game

---

## 🎯 Next Steps

Une fois cette phase complétée et mergée sur `main` :
1. Créer une branche `phase/03-use-cases`
2. Commencer **Phase 03 : Application Use Cases**

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
