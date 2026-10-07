# PRD — Phase 06 : UI Foundation

## 📌 Résumé

Poser les **fondations de l'interface utilisateur** : configuration Tauri + SvelteKit, design system, stores, routing, et commandes Tauri. Cette phase prépare linfrastructure pour que les vues principales (Phase 07) puissent être implémentées sans bloquer sur la configuration.

---

## 🎯 Contexte

**Problème** : Toutes les couches backend sont opérationnelles (Phases 01-03), mais il n'y a pas encore d'interface utilisateur. Sans une bonne fondation UI, l'implémentation des vues principales sera chaotique et difficile à maintenir.

**Phases précédentes** :
- Phase 00 : Bootstrap (Tauri + SvelteKit configurés)
- Phase 01 : Domain Layer (entités, services)
- Phase 02 : Persistence Layer (SQLite + Drizzle)
- Phase 03 : Application Use Cases (orchestration)

**Objectif** : Créer une application qui :
- Démarre avec `npm run tauri dev`
- A un design system cohérent (Tailwind CSS)
- A des stores Svelte fonctionnels
- A toutes les commandes Tauri câblées
- **Sans encore implémenter** les vues complexes (Phase 07)

**Règle absolue** : **Les stores ne contiennent AUCUNE logique métier.** Ils appellent des commandes Tauri ou des use cases.

---

## ✅ In Scope

### Configuration Tauri
- [ ] `src-tauri/src/main.rs` — Configuration de base Tauri
  - Window : titre = "NextGame", dimensions = 1200x800, résizable
  - Permissions : filesystem (pour accéder à appDataDir)
  - Plugins : fs, path, dialog (pour les backups)
  
  ```rust
  // Exemple de configuration window
  tauri::WindowBuilder::new()
      .title("NextGame")
      .inner_size(1200.0, 800.0)
      .resizable(true)
  ```

- [ ] `src-tauri/src/commands.rs` — Toutes les commandes exposées à la UI
  ```rust
  // Chaque commande est marquée avec #[tauri::command]
  #[tauri::command]
  async fn get_all_games() -> Result<..., ...> { ... }
  
  #[tauri::command]
  async fn add_game(payload: serde_json::Value) -> Result<..., ...> { ... }
  
  #[tauri::command]
  async fn update_game(payload: serde_json::Value) -> Result<..., ...> { ... }
  
  #[tauri::command]
  async fn delete_game(id: String) -> Result<(), ...> { ... }
  
  #[tauri::command]
  async fn reorder_games(payload: serde_json::Value) -> Result<(), ...> { ... }
  
  #[tauri::command]
  async fn calculate_ranking() -> Result<..., ...> { ... }
  
  #[tauri::command]
  async fn export_games() -> Result<String, ...> { ... }
  
  #[tauri::command]
  async fn import_games(file_path: String) -> Result<..., ...> { ... }
  
  #[tauri::command]
  async fn get_backups() -> Result<..., ...> { ... }
  
  #[tauri::command]
  async fn get_api_config() -> Result<..., ...> { ... }
  
  #[tauri::command]
  async fn save_api_config(config: serde_json::Value) -> Result<(), ...> { ... }
  
  #[tauri::command]
  async fn sync_game_metadata(payload: serde_json::Value) -> Result<..., ...> { ... }
  ```

- [ ] `src-tauri/tauri.conf.json` — Configuration Tauri complète
  - allowlist : permissions filesystem pour appDataDir
  - bundle identifier : `com.nextgame.app`

### Service IPC TypeScript
- [ ] `src/infrastructure/tauri/TauriGameService.ts` — Wrapper TypeScript pour les appels Tauri
  ```typescript
  import { invoke } from '@tauri-apps/api/core';
  import type { Game, RankedGame, GameList, BackupFile, ApiConfig } from '../../domain';
  import type { AddGameDTO, UpdateGameDTO, ReorderGamesDTO, SyncMetadataDTO } from '../../application';
  
  export const TauriGameService = {
    // Games
    getAllGames: (): Promise<GameList> => invoke('get_all_games'),
    addGame: (dto: AddGameDTO): Promise<Game> => invoke('add_game', { payload: dto }),
    updateGame: (dto: UpdateGameDTO): Promise<Game> => invoke('update_game', { payload: dto }),
    deleteGame: (id: string): Promise<void> => invoke('delete_game', { id }),
    reorderGames: (dto: ReorderGamesDTO): Promise<void> => invoke('reorder_games', { payload: dto }),
    calculateRanking: (): Promise<RankedGame[]> => invoke('calculate_ranking'),
    
    // Backup
    exportGames: (): Promise<string> => invoke('export_games'),
    importGames: (filePath: string): Promise<{ imported: number }> => invoke('import_games', { filePath }),
    getBackups: (): Promise<BackupFile[]> => invoke('get_backups'),
    
    // API Config
    getApiConfig: (): Promise<ApiConfig> => invoke('get_api_config'),
    saveApiConfig: (config: ApiConfig): Promise<void> => invoke('save_api_config', { config }),
    
    // Metadata
    syncMetadata: (dto: SyncMetadataDTO): Promise<Game> => invoke('sync_game_metadata', { payload: dto }),
  };
  ```

### Stores Svelte
- [ ] `src/presentation/stores/games.store.ts` — État principal des jeux
  ```typescript
  import { writable, derived } from 'svelte/store';
  import { TauriGameService } from '../../infrastructure/tauri/TauriGameService';
  import type { Game } from '../../domain';
  
  export const ownedGames = writable<Game[]>([]);
  export const unownedGames = writable<Game[]>([]);
  export const isLoading = writable<boolean>(false);
  export const error = writable<string | null>(null);
  
  export async function loadGames(): Promise<void> {
    isLoading.set(true);
    error.set(null);
    try {
      const list = await TauriGameService.getAllGames();
      ownedGames.set(list.owned);
      unownedGames.set(list.unowned);
    } catch (err) {
      error.set('Failed to load games');
      console.error(err);
    } finally {
      isLoading.set(false);
    }
  }
  ```

- [ ] `src/presentation/stores/ranking.store.ts` — État du classement
  ```typescript
  import { writable } from 'svelte/store';
  import type { RankedGame } from '../../domain';
  
  export const rankedGames = writable<RankedGame[]>([]);
  export const isRankingLoading = writable<boolean>(false);
  
  export async function loadRanking(): Promise<void> {
    isRankingLoading.set(true);
    const ranking = await TauriGameService.calculateRanking();
    rankedGames.set(ranking);
    isRankingLoading.set(false);
  }
  ```

- [ ] `src/presentation/stores/ui.store.ts` — État UI global
  ```typescript
  import { writable } from 'svelte/store';
  
  export type ActiveView = 'games' | 'ranking' | 'settings';
  export type SortMode = 'final' | 'manual' | 'metascore' | 'hltb-main' | 'hltb-completionist';
  export type SortDirection = 'asc' | 'desc';
  
  export const activeView = writable<ActiveView>('games');
  export const sortMode = writable<SortMode>('final');
  export const sortDirection = writable<SortDirection>('asc');
  export const searchQuery = writable<string>('');
  export const selectedGenres = writable<string[]>([]);
  export const selectedPlatforms = writable<string[]>([]);
  export const showOwnedOnly = writable<boolean>(false);
  ```

- [ ] `src/presentation/stores/notifications.store.ts` — Notifications/toasts
  ```typescript
  import { writable } from 'svelte/store';
  
  export interface Notification {
    id: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    timeout: number; // ms (default: 5000)
  }
  
  export const notifications = writable<Notification[]>([]);
  
  export function addNotification(message: string, type: Notification['type'] = 'info'): void {
    const id = crypto.randomUUID();
    notifications.update(n => [...n, { id, message, type, timeout: 5000 }]);
    setTimeout(() => removeNotification(id), 5000);
  }
  
  export function removeNotification(id: string): void {
    notifications.update(n => n.filter(n => n.id !== id));
  }
  ```

- [ ] `src/presentation/stores/index.ts` — Export centralisé

### Design System (Tailwind CSS v4)
- [ ] `src/presentation/styles/globals.css` — Reset et base styles
  ```css
  @import 'tailwindcss';
  
  @layer reset {
    html {
      @apply antialiased;
    }
    body {
      @apply bg-[var(--color-bg)] text-[var(--color-text)];
    }
  }
  ```

- [ ] `src/presentation/styles/tokens.css` — Design tokens (couleurs, spacing, radius)
  ```css
  @layer base {
    :root {
      /* Couleurs - Theme sombre */
      --color-bg: #0f1117;
      --color-surface: #1a1d27;
      --color-surface-alt: #22263a;
      --color-border: #2e3248;
      --color-border-hover: #3e4258;
      --color-accent: #7c6af7;
      --color-accent-hover: #9b8cff;
      --color-accent-pressed: #6c5ae7;
      --color-text: #e8eaf0;
      --color-text-muted: #8891a8;
      --color-text-secondary: #a8b2d1;
      
      /* Statuts */
      --color-owned: #4ade80;
      --color-owned-bg: #1f4f32;
      --color-unowned: #f59e0b;
      --color-unowned-bg: #5c3b00;
      --color-danger: #ef4444;
      --color-danger-bg: #7f1d1d;
      --color-success: #22c55e;
      --color-warning: #f59e0b;
      --color-info: #3b82f6;
      
      /* Spacing */
      --space-1: 0.25rem;
      --space-2: 0.5rem;
      --space-3: 0.75rem;
      --space-4: 1rem;
      --space-6: 1.5rem;
      --space-8: 2rem;
      --space-12: 3rem;
      --space-16: 4rem;
      
      /* Radius */
      --radius-sm: 6px;
      --radius-md: 10px;
      --radius-lg: 16px;
      --radius-full: 9999px;
      
      /* Typographie */
      --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
      --font-mono: 'JetBrains Mono', 'Fira Code', monospace;
      
      /* Shadows */
      --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
      --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
      --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
      
      /* Transitions */
      --transition-fast: 150ms ease;
      --transition-normal: 250ms ease;
    }
  }
  ```

- [ ] `src/presentation/styles/utilities.css` — Classes utilitaires supplémentaires
  ```css
  @layer utilities {
    .text-balance {
      text-wrap: balance;
    }
    
    .scrollbar-thin::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    
    .scrollbar-thin::-webkit-scrollbar-track {
      background: var(--color-surface);
    }
    
    .scrollbar-thin::-webkit-scrollbar-thumb {
      background: var(--color-border-hover);
      border-radius: var(--radius-full);
    }
    
    .scrollbar-thin::-webkit-scrollbar-thumb:hover {
      background: var(--color-border);
    }
  }
  ```

- [ ] Importer Google Fonts (Inter) dans `src/routes/+layout.svelte`
  ```svelte
  <svelte:head>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono&display=swap" rel="stylesheet" />
  </svelte:head>
  ```

### Routing SvelteKit
- [ ] `src/routes/+layout.svelte` — Layout principal avec sidebar
  ```svelte
  <script lang="ts">
    import Sidebar from '$lib/components/Sidebar.svelte';
    import { activeView } from '$lib/stores/ui.store';
  </script>
  
  <div class="flex h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
    <Sidebar />
    <main class="flex-1 overflow-auto">
      <slot />
    </main>
  </div>
  ```

- [ ] `src/routes/+page.svelte` — Page d'accueil (redirect vers /games)
  ```svelte
  <script lang="ts">
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';
    
    onMount(() => {
      goto('/games');
    });
  </script>
  
  <div>Redirecting to /games...</div>
  ```

- [ ] `src/routes/games/+page.svelte` — Page principale (placeholder pour Phase 07)
  ```svelte
  <h1 class="text-2xl font-bold p-6">Jeux - Work in Progress (Phase 06)</h1>
  ```

- [ ] `src/routes/ranking/+page.svelte` — Page classement (placeholder pour Phase 07)
  ```svelte
  <h1 class="text-2xl font-bold p-6">Classement - Work in Progress (Phase 06)</h1>
  ```

### Composants de Base
- [ ] `src/presentation/components/Button.svelte`
  ```svelte
  <script lang="ts">
    export let variant: 'primary' | 'secondary' | 'danger' | 'ghost' = 'primary';
    export let size: 'sm' | 'md' | 'lg' = 'md';
    export let disabled: boolean = false;
  </script>
  
  <button
    {disabled}
    class="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] 
           font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2
           disabled:opacity-50 disabled:cursor-not-allowed
           {variant === 'primary' && 'bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] focus:ring-[var(--color-accent)]'}
           {variant === 'secondary' && 'bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] border border-[var(--color-border)]'}
           {variant === 'danger' && 'bg-[var(--color-danger)] text-white hover:bg-[var(--color-danger-bg)] focus:ring-[var(--color-danger)]'}
           {variant === 'ghost' && 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]'}
           {size === 'sm' && 'px-3 py-1.5 text-sm'}
           {size === 'md' && 'px-4 py-2 text-base'}
           {size === 'lg' && 'px-6 py-3 text-lg'}"
  >
    <slot />
  </button>
  ```

- [ ] `src/presentation/components/Badge.svelte`
  ```svelte
  <script lang="ts">
    export let variant: 'owned' | 'unowned' | 'genre' | 'platform' | 'metascore' | 'info' = 'genre';
  </script>
  
  <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                {variant === 'owned' && 'bg-[var(--color-owned-bg)] text-[var(--color-owned)]'}
                {variant === 'unowned' && 'bg-[var(--color-unowned-bg)] text-[var(--color-unowned)]'}
                {variant === 'genre' && 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)]'}
                {variant === 'platform' && 'bg-[var(--color-surface-alt)] text-[var(--color-accent)]'}
                {variant === 'metascore' && 'bg-[var(--color-surface-alt)] text-[var(--color-success)]'}
                {variant === 'info' && 'bg-[var(--color-surface-alt)] text-[var(--color-info)]'}">
    <slot />
  </span>
  ```

- [ ] `src/presentation/components/Spinner.svelte`
- [ ] `src/presentation/components/Toast.svelte` (connecté à notifications.store)
- [ ] `src/presentation/components/ErrorMessage.svelte`
- [ ] `src/presentation/components/Sidebar.svelte` — Navigation principale
  ```svelte
  <nav class="w-64 h-full bg-[var(--color-surface)] border-r border-[var(--color-border)] p-4 flex flex-col">
    <div class="flex items-center gap-3 mb-8">
      <h1 class="text-xl font-bold">NextGame</h1>
    </div>
    <ul class="space-y-2">
      <li>
        <a href="/games" class="flex items-center gap-3 px-3 py-2 rounded-[var(--radius-md)] 
                          hover:bg-[var(--color-surface-alt)] transition-colors">
          🎮 Mes jeux
        </a>
      </li>
      <li>
        <a href="/ranking" class="flex items-center gap-3 px-3 py-2 rounded-[var(--radius-md)] 
                          hover:bg-[var(--color-surface-alt)] transition-colors">
          📊 Classement
        </a>
      </li>
      <li>
        <a href="/settings" class="flex items-center gap-3 px-3 py-2 rounded-[var(--radius-md)] 
                          hover:bg-[var(--color-surface-alt)] transition-colors">
          ⚙️ Paramètres
        </a>
      </li>
    </ul>
  </nav>
  ```

- [ ] `src/presentation/components/index.ts` — Export centralisé

---

## ❌ Out of Scope

- [ ] Aucune vue liste avec drag & drop (Phase 07)
- [ ] Aucune vue classement peuplée (Phase 07)
- [ ] Aucun filtre (Phase 07)
- [ ] Aucun formulaire ajout/édition (Phase 07)
- [ ] Aucune page settings fonctionnelle (Phase 08)
- [ ] Aucune animation complexe
- [ ] Aucune virtualisation des listes
- [ ] Aucune gestion d'état complexe (utiliser les stores de base)

---

## 👥 Personas / Users

| Persona | Besoin | Impact |
|---------|--------|--------|
| **Utilisateur Final** | Avoir une interface réactive et cohérente | High |
| **Développeur** | Pouvoir commencer à développer les vues sans bloquer sur la configuration | Critical |

---

## 🔄 User Flows

### Flow 1 : Démarrage de l'application
```
1. Utilisateur exécute `npm run tauri dev`
2. Fenêtre Tauri s'ouvre
3. Layout principal avec sidebar s'affiche
4. Redirection automatique vers /games
5. "Work in Progress" s'affiche
```

### Flow 2 : Navigation
```
1. Utilisateur clique sur "Classement" dans la sidebar
2. URL change vers /ranking
3. Page classement s'affiche
4. Utilisateur clique sur "Mes jeux"
5. Retour à /games
```

---

## 🏗️ Data Model

**Aucun nouveau type** — utilise les types existants du domaine et de l'application.

---

## 🔌 Intégrations Externes

| Librairie | Usage | Version |
|-----------|-------|---------|
| `svelte` | Framework UI | Latest |
| `@sveltejs/kit` | Routing, SSR | Latest |
| `tailwindcss` | Styling | v4.x |
| `@tailwindcss/vite` | Plugin Tailwind | Latest |
| `@tauri-apps/api` | Appels Tauri depuis frontend | Latest |
| `@tauri-apps/plugin-fs` | Accès filesystem | Latest |
| `@tauri-apps/plugin-dialog` | Dialogues de fichier | Latest |

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] `npm run tauri dev` démarre sans erreur
- [ ] Une fenêtre Tauri visible s'ouvre
- [ ] La navigation entre `/games` et `/ranking` fonctionne
- [ ] La sidebar est visible et cliquable
- [ ] Les design tokens (couleurs, spacing) s'appliquent

### Technique
- [ ] Design tokens définis dans `tokens.css`
- [ ] Stores créés et typés (sans logique métier)
- [ ] `TauriGameService` créé avec tous les appels typés
- [ ] Composants de base créés et utilisables
- [ ] Routing SvelteKit fonctionnel
- [ ] Google Fonts (Inter) chargées

### UI/UX
- [ ] Theme sombre appliqué par défaut
- [ ] Typographie cohérente
- [ ] Espacement cohérent
- [ ] Couleurs accessibles (contrast suffisant)

### Vérification manuelle (pas de tests Vitest pour la UI dans cette phase)
- [ ] L'app démarre avec `npm run tauri dev`
- [ ] La navigation entre `/games` et `/ranking` fonctionne
- [ ] Les design tokens s'appliquent (fond sombre visible)
- [ ] Les composants de base s'affichent sans erreur
- [ ] Créer une page `/dev` de démonstration temporaire pour tester les composants

---

## ⚠️ Contraintes Techniques

- **Ne JAMAIS** mettre de logique métier dans les stores ou composants
- **Ne JAMAIS** mettre de logique métier dans les commandes Tauri (Rust)
- **Toujours** typer les props des composants
- **Toujours** utiliser les design tokens pour les styles (pas de hardcoded colors)
- **Tauri** : Garder Rust minimal (seulement le shell et les commandes IPC)
- **SvelteKit** : Mode SPA (pas de SSR pour une app desktop)

---

## 📅 Planning & Dépendances

### Dépendances
- ✅ **Phase 00** (Bootstrap) — Tauri + SvelteKit configurés
- ✅ **Phase 01** (Domain Layer) — entités et types
- ✅ **Phase 02** (Persistence Layer) — repository
- ✅ **Phase 03** (Application Use Cases) — use cases

### Bloque
- ✅ **Phase 07** (UI Main Views) — a besoin de la fondation UI
- ✅ **Phase 08** (UI Settings) — a besoin de la fondation UI

### Parallélisation
- ✅ **Peut être parallélisée** avec :
  - Phase 04 (Backup & Export) — **aucune dépendance entre elles**
  - Phase 05 (API Providers) — **aucune dépendance entre elles**

⚠️ **Important** : Phase 04, 05, et 06 peuvent toutes être travaillées **en parallèle** après que Phase 03 soit mergée.

### Estimation
- **Complexité** : Moyenne (beaucoup de configuration, mais peu de logique)
- **Temps estimé** : 6-8 heures
- **Nombre de commits** : 8-12
- **Priorité des tests** : Moyenne (vérification manuelle suffisante pour cette phase)

---

## 📚 Références

- [Tauri Documentation](https://tauri.app/v2/start/)
- [SvelteKit Documentation](https://kit.svelte.dev/)
- [Tailwind CSS v4 Documentation](https://tailwindcss.com/)
- `.ia/architecture.md` — Structure des couches
- `.ia/development.md` — Workflow de développement

---

## 🎯 Next Steps

Une fois cette phase complétée et mergée sur `main` :
1. Créer une branche `phase/07-ui-main-views`
2. Commencer **Phase 07 : UI Main Views** (listes, drag & drop, filtres, formulaire)

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
