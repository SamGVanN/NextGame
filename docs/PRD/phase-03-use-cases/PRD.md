# PRD — Phase 03 : Application Use Cases

## 📌 Résumé

Implémenter la couche **application** qui orchestrent les interactions entre le domaine et l'infrastructure. Créer les use cases, les DTOs, et la logique d'orchestration sans aucune logique métier (qui reste dans domain/).

---

## 🎯 Contexte

**Problème** : La couche domaine (Phase 01) contient la logique métier, et la couche infrastructure (Phase 02) contient la persistance, mais il n'y a pas encore de couche pour **orchestrer** ces composants et les exposer à l'UI.

**Phases précédentes** :
- Phase 01 : Entités, value objects, services, ports
- Phase 02 : SQLite, Drizzle, repository concret

**Objectif** : Créer des **use cases** qui :
- Reçoivent des DTOs (Data Transfer Objects)
- Utilisent les ports du domaine (GameRepository, etc.)
- Appellent les services du domaine (ranking.service)
- Retournent des résultats typés
- **Ne contiennent AUCUNE logique métier** (tout est dans domain/)

**Règle absolue** : Les use cases **délèguent**, ils n'implémentent pas.

---

## ✅ In Scope

### DTOs (Data Transfer Objects)
- [ ] `src/application/dto/AddGameDTO.ts`
  ```typescript
  export interface AddGameDTO {
    title: string;
    owned: boolean;
    platform?: string;
    genres?: string[];
    notes?: string;
  }
  ```
- [ ] `src/application/dto/UpdateGameDTO.ts`
  ```typescript
  export interface UpdateGameDTO {
    id: string;
    title?: string;
    owned?: boolean;
    platform?: string;
    genres?: string[];
    metascore?: number | null;
    hltbMain?: number | null;
    hltbCompletionist?: number | null;
    notes?: string;
  }
  ```
- [ ] `src/application/dto/ReorderGamesDTO.ts`
  ```typescript
  export interface ReorderGamesDTO {
    owned: boolean;      // Quelle liste est réordonnée
    orderedIds: string[]; // IDs dans le nouvel ordre
  }
  ```
- [ ] `src/application/dto/FilterOptionsDTO.ts`
  ```typescript
  export interface FilterOptions {
    owned?: boolean;
    genres?: string[];
    platforms?: string[];
    searchQuery?: string;
  }
  ```

### Use Cases
- [ ] `src/application/use-cases/AddGameUseCase.ts`
  - Valide le DTO avec Zod
  - Détermine `manualRank` = dernier de la liste owned/unowned + 1
  - Crée l'entité `Game` via `createGame()`
  - Persiste via `GameRepository.save()`
  - Retourne le `Game` créé

- [ ] `src/application/use-cases/UpdateGameUseCase.ts`
  - Valide le DTO avec Zod
  - Récupère le jeu existant (lance `NotFoundError` si absent)
  - Merge les champs modifiés
  - Met à jour `updatedAt`
  - Persiste via `GameRepository.save()`

- [ ] `src/application/use-cases/DeleteGameUseCase.ts`
  - Vérifie que le jeu existe
  - Supprime via `GameRepository.delete()`
  - **Renumérote** les `manualRank` de la liste concernée (sans trous : 1, 2, 3...)

- [ ] `src/application/use-cases/ReorderGamesUseCase.ts`
  - Reçoit `orderedIds` dans le nouvel ordre
  - Réassigne `manualRank` : index + 1 pour chaque jeu
  - Persiste via `GameRepository.saveAll()`

- [ ] `src/application/use-cases/CalculateRankingUseCase.ts`
  - Récupère tous les jeux via `GameRepository.findAll()`
  - Appelle `rankGames()` du service domaine
  - Retourne `RankedGame[]`

- [ ] `src/application/use-cases/GetAllGamesUseCase.ts`
  - Récupère tous les jeux
  - Retourne `GameList` (séparé en `owned[]` et `unowned[]`, trié par `manualRank`)

- [ ] `src/application/use-cases/FilterGamesUseCase.ts`
  - Reçoit `FilterOptions`
  - Filtre en mémoire après `findAll()`
  - Respecte l'ordre `manualRank` après filtrage

### Validation Zod
- [ ] `src/application/dto/schemas.ts` — Schémas Zod pour tous les DTOs
  ```typescript
  export const AddGameSchema = z.object({
    title: z.string().min(1),
    owned: z.boolean(),
    platform: z.string().optional(),
    genres: z.array(z.string()).optional(),
    notes: z.string().optional(),
  });
  
  export type AddGameDTO = z.infer<typeof AddGameSchema>;
  ```

### Gestion des Erreurs
- [ ] `src/application/errors/ApplicationError.ts` — Classe de base
- [ ] `src/application/errors/ValidationError.ts` — Erreur de validation DTO
- [ ] `src/application/errors/UseCaseError.ts` — Erreur générique use case

### Index des Use Cases
- [ ] `src/application/use-cases/index.ts` — Export centralisé
  ```typescript
  export * from './AddGameUseCase';
  export * from './UpdateGameUseCase';
  export * from './DeleteGameUseCase';
  export * from './ReorderGamesUseCase';
  export * from './CalculateRankingUseCase';
  export * from './GetAllGamesUseCase';
  export * from './FilterGamesUseCase';
  ```

---

## ❌ Out of Scope

- [ ] Aucune logique métier dans les use cases (tout est dans domain/)
- [ ] Aucune implémentation de persistance (c'est infrastructure/)
- [ ] Aucune UI (composants, stores, routing)
- [ ] Aucune API externe (sera dans Phase 05)
- [ ] Aucune gestion de backup/export (sera dans Phase 04)
- [ ] Aucune optimisation de performance

---

## 👥 Personas / Users

| Persona | Besoin | Impact |
|---------|--------|--------|
| **Développeur** | Avoir des use cases bien typés pour les appeler depuis l'UI | Critical |
| **Utilisateur Final** | Pouvoir ajouter, modifier, supprimer, filtrer ses jeux | Critical |

---

## 🔄 User Flows

*Aucun flow utilisateur direct pour cette phase (couche application interne).*

**Flow Technique** :
```
1. UI appelle AddGameUseCase.execute(addGameDTO)
2. AddGameUseCase valide le DTO avec Zod
3. AddGameUseCase crée l'entité Game via createGame()
4. AddGameUseCase appelle GameRepository.save(game)
5. AddGameUseCase retourne le Game créé
6. UI affiche le nouveau jeu dans la liste
```

---

## 🏗️ Data Model

**Aucun nouveau type** — utilise les types existants du domaine (Game, RankedGame, GameList) et les DTOs définis dans application/dto/.

---

## 🔌 Intégrations Externes

| Librairie | Usage | Version |
|-----------|-------|---------|
| `zod` | Validation des DTOs | Latest |

**Intégrations Internes** :
- `domain/entities/Game` — Entité Game
- `domain/services/ranking.service` — Service de ranking
- `domain/ports/GameRepository` — Port pour la persistance

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] `AddGameUseCase` crée un jeu avec le bon `manualRank`
- [ ] `UpdateGameUseCase` merge correctement les champs modifiés
- [ ] `DeleteGameUseCase` supprime le jeu et renumérote sans trous
- [ ] `ReorderGamesUseCase` réassigne les `manualRank` selon l'ordre
- [ ] `CalculateRankingUseCase` délègue à `rankGames()` et retourne le bon ordre
- [ ] `GetAllGamesUseCase` sépare et trie correctement owned/unowned
- [ ] `FilterGamesUseCase` filtre correctement par tous les critères

### Technique
- [ ] Chaque use case reçoit ses dépendances par **injection de constructeur**
- [ ] Aucun import concret (SQLite, Tauri, Svelte) dans `application/`
- [ ] Validation Zod sur **tous** les DTOs d'entrée
- [ ] Les use cases **ne contiennent AUCUNE** logique métier
- [ ] `ReorderGamesUseCase` renumérote **sans trous** (1, 2, 3... pas 1, 3, 5)

### Tests
- [ ] `src/tests/application/` — Tests unitaires avec **mocks** des ports
  ```typescript
  // Helper de test recommandé
  function createMockRepository(initialGames: Game[] = []): GameRepository {
    let store = [...initialGames];
    return {
      findAll: async () => store,
      findById: async (id) => store.find(g => g.id === id) ?? null,
      findByOwned: async (owned) => store.filter(g => g.owned === owned),
      save: async (game) => {
        store = [...store.filter(g => g.id !== game.id), game];
      },
      saveAll: async (games) => { store = games; },
      delete: async (id) => {
        store = store.filter(g => g.id !== id);
      },
      deleteAll: async () => { store = []; },
    };
  }
  ```
  - Couvrir tous les use cases avec :
    - Cas nominaux
    - Cas d'erreur (NotFoundError, ValidationError)
    - Edge cases (listes vides, doublons)

### Couverture
- [ ] 100% des use cases testés
- [ ] 100% des chemins de code couverts

---

## ⚠️ Contraintes Techniques

- **Ne JAMAIS** mettre de logique métier dans les use cases
  - ❌ BAD : `finalScore = manualRank * (owned ? 1 : 2)` dans le use case
  - ✅ GOOD : Appeler `rankGames()` du service domaine
- **Ne JAMAIS** importer depuis `infrastructure/` dans `application/`
- **Toujours** valider les DTOs avant de les utiliser
- **Toujours** utiliser l'injection de dépendances
- **Ne JAMAIS** utiliser `new` pour créer des entités (utiliser les factories du domaine)

---

## 📅 Planning & Dépendances

### Dépendances
- ✅ **Phase 00** (Bootstrap) — structure du projet
- ✅ **Phase 01** (Domain Layer) — entités, services, ports
- ✅ **Phase 02** (Persistence Layer) — repository concret

### Bloque
- ✅ **Phase 04** (Backup & Export) — a besoin des use cases de base
- ✅ **Phase 05** (API Providers) — a besoin de SyncMetadataUseCase (sera ajouté ici ou en Phase 05)
- ✅ **Phase 06** (UI Foundation) — a besoin des use cases pour l'UI

### Parallélisation
- ✅ **Peut être parallélisée** avec : Aucune (doit être après 02)
- ⚠️ **Note** : Phase 04 et Phase 05 peuvent commencer **dès que Phase 03 est mergée**

### Estimation
- **Complexité** : Élevée (beaucoup de use cases, tests complexes)
- **Temps estimé** : 6-10 heures
- **Nombre de commits** : 8-12
- **Priorité des tests** : **MAXIMUM** (100% couverture obligatoire)

---

## 📚 Références

- `.ia/architecture.md` — Structure des couches
- `.ia/coding-standards.md` — Conventions TypeScript
- `.ia/testing.md` — Stratégie de tests
- `docs/REFERENCE/domain-model.md` — Entité Game
- `docs/REFERENCE/ranking-rules.md` — Algorithme de ranking

---

## 🎯 Next Steps

Une fois cette phase complétée et mergée sur `main` :
1. **3 options parallèles** :
   - Créer une branche `phase/04-backup` → Commencer **Phase 04 : Backup & Export**
   - Créer une branche `phase/05-api-providers` → Commencer **Phase 05 : API Providers**
   - Créer une branche `phase/06-ui-foundation` → Commencer **Phase 06 : UI Foundation**

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
