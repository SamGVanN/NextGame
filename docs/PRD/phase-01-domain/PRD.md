# PRD — Phase 01 : Domain Layer

## 📌 Résumé

Créer la couche **domain** du projet : entités, value objects, services métier et ports (interfaces). Cette couche est **100% pure TypeScript** sans aucune dépendance externe (pas de SQLite, pas de Svelte, pas de Tauri, pas de fetch). C'est le cœur métier de l'application.

---

## 🎯 Contexte

**Problème** : Sans une couche domaine clairement définie, la logique métier sera dispersée dans tout le codebase, rendant le projet difficile à maintenir et à tester.

**Phase précédente** : Phase 00 (Bootstrap) a configuré la structure du projet. Maintenant nous devons remplir la couche `domain/` avec :
- Les entités métier (Game)
- Les value objects (ManualRank, Metascore, etc.)
- Les services métier (ranking.service)
- Les ports/interfaces (GameRepository, GameMetadataProvider)

**Règle absolue** : **domain/ doit avoir ZERO dépendances**. Tout ce qui est dans ce dossier doit être testable sans mock, sans base de données, sans API.

---

## ✅ In Scope

### Entités
- [ ] `src/domain/entities/Game.ts` — L'entité principale
  - Propriétés : id, title, owned, manualRank, platform, genres, metascore, hltbMain, hltbCompletionist, notes, createdAt, updatedAt
  - Méthodes : factory `createGame()`, validation des invariants

### Value Objects
- [ ] `src/domain/value-objects/ManualRank.ts` — Classement manuel (nombre ≥ 1)
- [ ] `src/domain/value-objects/Metascore.ts` — Score Metacritic (0-100 ou null)
- [ ] `src/domain/value-objects/HLTB.ts` — Durée de jeu en minutes (null si inconnu)
- [ ] `src/domain/value-objects/Platform.ts` — Type string validé (PC, PS5, Switch, etc.)
- [ ] `src/domain/value-objects/Genres.ts` — Tableau de strings non vide

### Services Métier
- [ ] `src/domain/services/ranking.service.ts` — **LE COEUR DU PROJET**
  - Fonction `rankGames(games: Game[]): RankedGame[]`
  - Algorithme : `finalScore = manualRank * (owned ? 1 : 2)`
  - Tri : finalScore ASC, puis owned DESC, puis title ASC
  - **Doit être 100% couvert par des tests**

### Types Partagés
- [ ] `src/domain/types/RankedGame.ts` — Type pour le résultat du ranking
  - Props : game, finalScore, position
- [ ] `src/domain/types/GameList.ts` — Type pour séparer owned/unowned
  - Props : owned, unowned

### Ports (Interfaces)
- [ ] `src/domain/ports/GameRepository.ts` — Interface pour la persistance
  - Méthodes : findAll(), findById(), findByOwned(), save(), saveAll(), delete(), deleteAll()
- [ ] `src/domain/ports/GameMetadataProvider.ts` — Interface pour les API externes
  - Méthodes : search(title), getById(externalId)
  - Type : GameMetadata (pour les résultats)
- [ ] `src/domain/ports/BackupService.ts` — Interface pour backup/export
  - Méthodes : export(games), import(filePath), listBackups()
- [ ] `src/domain/ports/HLTBProvider.ts` — Interface spécialisée pour HLTB
  - Méthodes : search(title)
  - Type : HLTBData

### Erreurs Domaine
- [ ] `src/domain/errors/DomainError.ts` — Classe de base pour les erreurs domaine
- [ ] `src/domain/errors/NotFoundError.ts` — Entité non trouvée
- [ ] `src/domain/errors/ValidationError.ts` — Validation échouée

### Constants
- [ ] `src/domain/constants/index.ts` — Constantes domaine (ex: MAX_METASCORE = 100)

---

## ❌ Out of Scope

- [ ] Aucune implémentation concrète (pas de SQLite, pas de fetch)
- [ ] Aucune logique d'application (use cases)
- [ ] Aucune UI (composants, stores)
- [ ] Aucune configuration d'infrastructure
- [ ] Aucune dépendance externe (même Zod n'est pas autorisé ici)
- [ ] Aucune gestion d'erreur réseau

---

## 👥 Personas / Users

| Persona | Besoin | Impact |
|---------|--------|--------|
| **Développeur** | Comprendre la structure domaine pour implémenter les autres couches | Critical |
| **Développeur** | Pouvoir tester le ranking sans base de données | Critical |
| **Utilisateur Final** | Avoir une logique de ranking fiable et prévisible | Critical |

---

## 🔄 User Flows

*Aucun flow utilisateur direct pour cette phase (couche interne).*

**Flow Développeur** :
```
1. Importer Game depuis domain/entities/Game
2. Créer un jeu : createGame({ title: "Elden Ring", ... })
3. Appeler rankGames([game1, game2, game3])
4. Recevoir les jeux triés selon l'algorithme
```

---

## 🏗️ Data Model

### Entité `Game`
```typescript
interface Game {
  id: string              // UUID v4
  title: string          // Required, non-empty
  owned: boolean         // true = possédé, false = wishlist
  manualRank: ManualRank // Nombre ≥ 1
  platform: Platform     // Ex: "PC", "PS5", "Switch"
  genres: Genres          // Tableau de strings
  metascore: Metascore | null  // 0-100 ou null
  hltbMain: HLTB | null        // Minutes ou null
  hltbCompletionist: HLTB | null // Minutes ou null
  notes: string           // Optionnel, texte libre
  createdAt: Date
  updatedAt: Date
}
```

### Type `RankedGame`
```typescript
interface RankedGame {
  game: Game
  finalScore: number     // Calculé : manualRank * (owned ? 1 : 2)
  position: number       // Position dans le classement (1-based)
}
```

### Type `GameMetadata` (pour les API)
```typescript
interface GameMetadata {
  title: string
  platform?: string
  genres?: string[]
  metascore?: number
  releaseYear?: number
  coverUrl?: string
  description?: string
  externalId?: string    // ID de l'API source
  source: 'rawg' | 'igdb' | 'hltb'
}
```

### Type `HLTBData`
```typescript
interface HLTBData {
  title: string
  hltbMain?: number        // Minutes
  hltbCompletionist?: number // Minutes
  source: 'hltb'
}
```

---

## 🔌 Intégrations Externes

**Aucune** pour cette phase. Les ports définissent les contrats, mais les implémentations (adapters) seront dans `infrastructure/`.

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] `rankGames()` produit le bon ordre selon l'algorithme :
  - `finalScore = manualRank * (owned ? 1 : 2)`
  - Tri par finalScore ASC
  - À égalité : owned DESC (owned = true passe avant)
  - À égalité : title ASC (alphabétique)

### Technique
- [ ] **Aucun import** dans `domain/` sauf :
  - TypeScript standard library
  - Autres fichiers dans `domain/`
- [ ] `domain/` **ne doit PAS importer** :
  - `sqlite`, `drizzle`, `tauri`, `svelte`, `fetch`, `axios`, etc.
- [ ] Toutes les entités ont des **factories** (ex: `createGame()`)
- [ ] Toutes les value objects ont des **invariants validés**

### Tests
- [ ] `src/tests/domain/ranking.spec.ts` existe avec 100% de couverture de `rankGames()`
- [ ] Tests pour :
  - Ordre par finalScore
  - Priorité owned sur unowned à score égal
  - Tri alphabétique à score + owned égal
  - Gestion des nulls (metascore, hltb)
  - Gestion des edge cases (vide array, 1 élément, tous même score)

### Documentation
- [ ] Chaque fichier dans `domain/` a un commentaire JSDoc
- [ ] L'algorithme de ranking est clairement documenté

---

## ⚠️ Contraintes Techniques

- **Branded Types** : Utiliser des branded types pour les value objects avec invariants
  ```typescript
  type ManualRank = number & { readonly __brand: 'ManualRank' }
  ```
- **Pas de classes** : Préférer les **interfaces** et **functions** aux classes (sauf pour les erreurs)
- **Pas de dépendances** : ZERO dépendance externe dans `domain/`
- **Pure Functions** : `rankGames()` doit être une pure function (même input → même output)

---

## 📅 Planning & Dépendances

### Dépendances
- ✅ **Phase 00** (Bootstrap) doit être mergée sur `main`

### Bloque
- ✅ **Phase 02** (Persistence Layer) — a besoin des entités et ports
- ✅ **Phase 03** (Application Use Cases) — a besoin des entités, services et ports
- ✅ **Phase 05** (API Providers) — a besoin du port GameMetadataProvider

### Parallélisation
- ❌ **Non parallélisable** avec Phase 02 (domain est prerequisite)
- ✅ **Peut être parallélisée** avec : Aucune autre phase (doit être avant 02 et 03)

### Estimation
- **Complexité** : Moyenne (l'algorithme de ranking est simple mais critique)
- **Temps estimé** : 4-6 heures
- **Nombre de commits** : 5-8
- **Priorité des tests** : MAXIMUM (100% couverture pour ranking.service)

---

## 📚 Références

- `.ia/ranking-rules.md` — **LE COEUR** (à lire absolument)
- `.ia/architecture.md` — Structure des couches
- `.ia/coding-standards.md` — Conventions TypeScript

---

## 🎯 Next Steps

Une fois cette phase complétée et mergée sur `main` :
1. Créer une branche `phase/02-persistence`
2. Commencer **Phase 02 : Persistence Layer** (SQLite + Drizzle)

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
