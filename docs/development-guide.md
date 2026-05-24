# Guide de développement — NextGame

## Ordre de développement

> ⚠️ Ne pas commencer par la UI. Risque de refaire l'architecture 3 fois.

```
Phase 1 — Domaine métier    (TypeScript pur, zéro dépendance)
Phase 2 — Persistance       (SQLite + Drizzle + repositories)
Phase 3 — APIs externes     (GameMetadataProvider + adapters)
Phase 4 — UI Svelte         (SvelteKit + drag & drop + filtres)
```

---

## Phase 1 — Domaine métier

**Objectif** : Modéliser le problème métier sans aucune dépendance technique.

Fichiers à créer :
```
src/domain/
├── entities/
│   └── Game.ts                   # Interface Game + factory function
├── value-objects/
│   ├── ManualRank.ts             # Branded type + validation
│   ├── Metascore.ts
│   └── HLTBDuration.ts
├── services/
│   └── ranking.service.ts        # calculateFinalScore + rankGames
├── ports/
│   ├── GameRepository.ts         # Interface repository
│   ├── GameMetadataProvider.ts   # Interface API providers
│   └── HLTBProvider.ts
└── types/
    └── index.ts                  # RankedGame, GameList, etc.
```

Livrables Phase 1 :
- [ ] `Game` entity complète avec types stricts
- [ ] Value objects avec invariants validés
- [ ] `rankGames()` implémentée et testée
- [ ] Ports définis (interfaces vides, pas d'implémentation)
- [ ] Tests unitaires sur le ranking (Vitest)

---

## Phase 2 — Persistance

**Objectif** : Implémenter le `GameRepository` avec SQLite + Drizzle.

```
src/infrastructure/database/
├── sqlite/
│   └── schema.ts                 # Schéma Drizzle
├── migrations/                   # Fichiers de migration Drizzle
└── repositories/
    └── SQLiteGameRepository.ts   # Implémente GameRepository
```

Livrables Phase 2 :
- [ ] Schéma Drizzle aligné sur le modèle domain
- [ ] `SQLiteGameRepository` qui implémente `GameRepository`
- [ ] Migrations fonctionnelles
- [ ] Tests d'intégration repository (base en mémoire)
- [ ] Backup automatique avant toute migration

---

## Phase 3 — APIs externes

**Objectif** : Implémenter les providers de métadonnées.

```
src/infrastructure/api/
├── rawg/
│   └── RAWGProvider.ts
├── igdb/
│   └── IGDBProvider.ts
└── hltb/
    └── HLTBProvider.ts
```

Livrables Phase 3 :
- [ ] `RAWGProvider` qui implémente `GameMetadataProvider`
- [ ] `IGDBProvider` qui implémente `GameMetadataProvider`
- [ ] `HLTBProvider` qui implémente `HLTBProvider`
- [ ] Gestion des erreurs réseau (timeout, rate limit)
- [ ] Config clés API via `appDataDir` Tauri

---

## Phase 4 — UI Svelte

**Objectif** : Construire l'interface. Simple, robuste, accessible.

```
src/presentation/
├── components/
│   ├── GameCard.svelte
│   ├── GameList.svelte
│   └── RankingView.svelte
├── stores/
│   └── games.store.ts
├── pages/
│   ├── +page.svelte              # Vue principale (listes)
│   └── ranking/+page.svelte     # Vue classement final
├── dnd/
│   └── DragDropList.svelte      # Wrapper drag & drop simple
└── styles/
    └── globals.css
```

> ⚠️ Drag & drop : commencer **simple et robuste**. Pas d'animations complexes, pas de virtualisation. SortableJS ou dnd-kit en mode minimal.

Livrables Phase 4 :
- [ ] Vue liste possédés / non possédés avec drag & drop
- [ ] Vue classement final avec dropdown de tri
- [ ] Filtres par genre, plateforme, owned
- [ ] Formulaire ajout / édition jeu
- [ ] Bouton sync métadonnées (déclenche provider)
- [ ] Export / Import JSON

---

## Conventions TypeScript

```ts
// ✅ Bon
function calculateFinalScore(game: Game): number {
  return game.manualRank * (game.owned ? 1 : 2)
}

// ❌ Mauvais — logique métier dans la UI
// Dans un composant Svelte :
// const score = game.manualRank * (game.owned ? 1 : 2)
```

| Convention | Règle |
|-----------|-------|
| `strict: true` dans tsconfig | Obligatoire |
| Pas de `any` | Jamais |
| Préférer fonctions pures | Dans `domain/` et `application/` |
| Nommage fichiers | `kebab-case.ts` pour fichiers, `PascalCase` pour classes/interfaces |
| Nommage use cases | Verbe + Noun + UseCase : `CalculateRankingUseCase` |
| Tests | Colocalisés dans `src/tests/` ou `.spec.ts` adjacent |

---

## Stack détaillée

| Outil | Usage | Notes |
|-------|-------|-------|
| **Tauri** | Shell desktop | Rust minimal |
| **SvelteKit** | Frontend | Mode SPA pour Tauri |
| **TypeScript** | Tout sauf Rust | `strict: true` |
| **SQLite** | Base locale | Via `tauri-plugin-sql` |
| **Drizzle ORM** | Schéma + migrations | Léger, type-safe |
| **Zod** | Validation runtime | DTOs, configs, API responses |
| **Vitest** | Tests | Rapide, natif ESM |
| **Tailwind CSS** | Styles | Utilitaire uniquement |
| **SortableJS** | Drag & drop | Simple et robuste |

---

## Commandes utiles

```bash
# Développement
npm run tauri dev

# Tests
npm run test
npm run test:watch

# Vérification types
npm run typecheck

# Build production
npm run tauri build
```

---

## Règles d'or

1. **Domain first** — Chaque fonctionnalité commence par le domaine
2. **Tests sur le ranking** — Toute règle de classement est testée
3. **Pas de logique dans la UI** — Les stores appellent des use cases
4. **Un adapter = un fichier** — RAWGProvider, IGDBProvider, etc.
5. **Backup avant migration** — Toujours snapshot avant schema change
