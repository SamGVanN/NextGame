# Phase 06 — UI Foundation

## Contexte

Toute la logique backend est opérationnelle (Phases 01–03 mergées).
Cette phase câble Tauri + SvelteKit et pose les fondations UI : design system, stores, routing, et commandes Tauri.

**Branche :** `phase/06-ui-foundation`
**Dépend de :** Phase 03 mergée sur `main`
**Note :** Phases 04 et 05 peuvent être mergées avant ou après cette phase.

---

## Objectif

Disposer d'une app qui démarre, avec un design system cohérent, des stores fonctionnels, et toutes les commandes Tauri câblées — sans encore implémenter les vues complexes.

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/architecture.md`

---

## Règles absolues

- Les stores ne contiennent **aucune logique métier**
- Les stores appellent des commandes Tauri ou des use cases
- Le design system est défini une fois dans `styles/` — pas de styles inline ad-hoc

---

## Livrables attendus

### 1. Commandes Tauri

```
src-tauri/src/
├── main.rs         # Shell Tauri uniquement
└── commands.rs     # Toutes les commandes exposées à la UI
```

Commandes à exposer (via `#[tauri::command]`) :

```rust
// Chaque commande appelle la logique TypeScript via Node.js sidecar
// OU utilise tauri-plugin-sql directement côté Rust minimal

get_all_games()
add_game(payload)
update_game(payload)
delete_game(id)
reorder_games(payload)
calculate_ranking()
export_games()
import_games(file_path)
get_backups()
get_api_config()
save_api_config(config)
sync_game_metadata(payload)
```

> **Stratégie recommandée** : Utiliser `tauri-plugin-sql` pour accéder à SQLite côté Rust si nécessaire, ou exposer les use cases TypeScript via IPC. Garder Rust minimal.

### 2. Service IPC TypeScript

```
src/infrastructure/tauri/TauriGameService.ts
```

Wrapper TypeScript pour les appels Tauri :

```ts
import { invoke } from '@tauri-apps/api/core'
import type { Game, RankedGame, GameList } from '../../domain'

export const TauriGameService = {
  getAllGames: (): Promise<GameList> => invoke('get_all_games'),
  addGame: (dto: AddGameDTO): Promise<Game> => invoke('add_game', { payload: dto }),
  updateGame: (dto: UpdateGameDTO): Promise<Game> => invoke('update_game', { payload: dto }),
  deleteGame: (id: string): Promise<void> => invoke('delete_game', { id }),
  reorderGames: (dto: ReorderGamesDTO): Promise<void> => invoke('reorder_games', { payload: dto }),
  calculateRanking: (): Promise<RankedGame[]> => invoke('calculate_ranking'),
  exportGames: (): Promise<string> => invoke('export_games'),
  importGames: (filePath: string): Promise<{ imported: number }> => invoke('import_games', { filePath }),
  syncMetadata: (dto: SyncMetadataDTO): Promise<Game> => invoke('sync_game_metadata', { payload: dto }),
}
```

### 3. Stores Svelte

```
src/presentation/stores/
├── games.store.ts         # État principal : owned[], unowned[]
├── ranking.store.ts       # État du classement final calculé
├── ui.store.ts            # État UI : loading, error, activeView, sortMode, filters
└── notifications.store.ts # Toast / messages d'erreur
```

```ts
// games.store.ts — exemple
import { writable, derived } from 'svelte/store'

export const ownedGames = writable<Game[]>([])
export const unownedGames = writable<Game[]>([])

export async function loadGames() {
  const list = await TauriGameService.getAllGames()
  ownedGames.set(list.owned)
  unownedGames.set(list.unowned)
}
```

### 4. Design System

```
src/presentation/styles/
├── globals.css       # Reset, variables CSS, typographie
├── tokens.css        # Design tokens (couleurs, spacing, radius...)
└── utilities.css     # Classes utilitaires minimales
```

Tokens de base :

```css
/* tokens.css */
:root {
  /* Couleurs */
  --color-bg:           #0f1117;
  --color-surface:      #1a1d27;
  --color-surface-alt:  #22263a;
  --color-border:       #2e3248;
  --color-accent:       #7c6af7;
  --color-accent-hover: #9b8cff;
  --color-text:         #e8eaf0;
  --color-text-muted:   #8891a8;
  --color-owned:        #4ade80;
  --color-unowned:      #f59e0b;
  --color-danger:       #ef4444;

  /* Spacing */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;

  /* Radius */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;

  /* Typographie */
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}
```

Google Fonts à importer : **Inter** (weights 400, 500, 600, 700).

### 5. Routing SvelteKit

```
src/routes/
├── +layout.svelte           # Layout principal avec sidebar
├── +page.svelte             # Redirect vers /games
├── games/
│   └── +page.svelte         # Vue principale (listes DnD)
└── ranking/
    └── +page.svelte         # Vue classement final
```

### 6. Composants de base

```
src/presentation/components/
├── Button.svelte           # Bouton avec variantes (primary, secondary, danger, ghost)
├── Badge.svelte            # Badge owned/unowned/genre
├── Spinner.svelte          # Loading state
├── Toast.svelte            # Notification
├── ErrorMessage.svelte     # Affichage d'erreur
└── Sidebar.svelte          # Navigation principale
```

---

## Tests attendus

Pas de tests Vitest pour la UI dans cette phase.

Vérification manuelle :
- [ ] L'app démarre avec `npm run tauri dev`
- [ ] La navigation entre `/games` et `/ranking` fonctionne
- [ ] Les design tokens s'appliquent (fond sombre visible)
- [ ] Les composants de base s'affichent sans erreur (créer une page `/dev` de démonstration temporaire)

---

## Critères d'acceptation

- [ ] `npm run tauri dev` démarre sans erreur
- [ ] `npm run typecheck` passe
- [ ] Design tokens définis dans `tokens.css`
- [ ] Stores créés et typés (sans logique métier)
- [ ] `TauriGameService` créé avec tous les appels typés
- [ ] Composants de base créés et utilisables
- [ ] Routing SvelteKit fonctionnel

---

## Ce qui n'est PAS dans cette phase

- Vue liste avec drag & drop (Phase 07)
- Vue classement peuplée (Phase 07)
- Filtres (Phase 07)
- Formulaire ajout/édition (Phase 07)
- Page settings (Phase 08)
