# PRD — Phase 07 : UI Main Views

## 📌 Résumé

Implémenter les **vues principales** de l'application : listes avec drag & drop, classement final, filtres, et formulaire d'ajout/édition. Cette phase rend l'application **utilisable** pour la gestion de base de la backlog.

---

## 🎯 Contexte

**Problème** : La fondation UI est posée (Phase 06), mais il n'y a pas encore de fonctionnalités utilisateur. L'utilisateur ne peut pas : ajouter des jeux, les réordonner, les filtrer, ou voir le classement final.

**Phases précédentes** :
- Phase 06 : UI Foundation (design system, stores, routing, commandes Tauri)
- Phase 03 : Use cases (AddGame, UpdateGame, DeleteGame, ReorderGames, CalculateRanking, FilterGames, SyncMetadata)

**Objectif** : Créer une **expérience utilisateur complète** pour :
- Ajouter, modifier, supprimer des jeux
- Réordonner les jeux par drag & drop
- Filtrer les listes
- Voir le classement final calculé

**Règle absolue** : **Aucune logique métier dans les composants.** Les composants appellent les stores, les stores appellent `TauriGameService`, qui appelle les use cases.

---

## ✅ In Scope

### Vue Principale — `/games`
- [ ] `src/routes/games/+page.svelte` — Layout deux colonnes
  ```svelte
  <script lang="ts">
    import GameList from '$lib/components/GameList.svelte';
    import FilterBar from '$lib/components/FilterBar.svelte';
    import { ownedGames, unownedGames } from '$lib/stores/games.store';
    import { loadGames } from '$lib/stores/games.store';
    
    // Charger les jeux au montage
    loadGames();
  </script>
  
  <div class="p-6 space-y-6">
    <FilterBar />
    
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <GameList games={$ownedGames} owned={true} />
      <GameList games={$unownedGames} owned={false} />
    </div>
  </div>
  ```

### Composant `GameList.svelte`
- [ ] `src/presentation/components/GameList.svelte`
  - Props : `games`, `owned`, `onReorder`, `onDelete`, `onEdit`, `onSyncMetadata`
  - Affiche une liste de `GameCard`
  - Gère le drag & drop avec **SortableJS**
  
  ```svelte
  <script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import Sortable from 'sortablejs';
    import GameCard from './GameCard.svelte';
    
    export let games: Game[];
    export let owned: boolean;
    export let onReorder: (orderedIds: string[]) => void;
    export let onDelete: (id: string) => void;
    export let onEdit: (game: Game) => void;
    export let onSyncMetadata: (game: Game) => void;
    
    let listElement: HTMLUListElement;
    
    onMount(() => {
      const sortable = Sortable.create(listElement, {
        animation: 150,
        handle: '.drag-handle',
        ghostClass: 'sortable-ghost',
        onEnd: (event) => {
          const orderedIds = Array.from(listElement.children).map(
            (child) => (child as HTMLElement).dataset.id!
          );
          onReorder(orderedIds);
        },
      });
      
      return () => sortable.destroy();
    });
  </script>
  
  <ul
    bind:this={listElement}
    class="space-y-3"
  >
    {#each games as game (game.id)}
      <li data-id={game.id}>
        <GameCard
          {game}
          owned={owned}
          onDelete={() => onDelete(game.id)}
          onEdit={() => onEdit(game)}
          onSyncMetadata={() => onSyncMetadata(game)}
        />
      </li>
    {/each}
  </ul>
  ```

### Composant `GameCard.svelte`
- [ ] `src/presentation/components/GameCard.svelte`
  - Affiche toutes les informations d'un jeu
  - Contient une poignée de drag (icône ≡)
  
  ```svelte
  <script lang="ts">
    import Badge from './Badge.svelte';
    import type { Game } from '../../domain';
    
    export let game: Game;
    export let owned: boolean;
    export let onDelete: () => void;
    export let onEdit: () => void;
    export let onSyncMetadata: () => void;
    
    // Couleur du metascore
    $: metascoreColor = game.metascore == null ? 'muted' 
      : game.metascore >= 75 ? 'success' 
      : game.metascore >= 50 ? 'warning' 
      : 'danger';
    
    // Formatage HLTB (minutes → heures)
    $: formatMinutes = (minutes: number | null | undefined) => {
      if (minutes == null) return '';
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    };
  </script>
  
  <div class="bg-[var(--color-surface)] border border-[var(--color-border)] 
              rounded-[var(--radius-md)] p-4 flex items-start gap-4 hover:bg-[var(--color-surface-alt)] transition-colors">
    <!-- Poignée de drag -->
    <button class="drag-handle cursor-grab active:cursor-grabbing text-[var(--color-text-muted)]" on:click|stopPropagation>
      ≡
    </button>
    
    <!-- Contenu -->
    <div class="flex-1 min-w-0">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="font-semibold text-[var(--color-text)] truncate">{game.title}</h3>
          <p class="text-sm text-[var(--color-text-muted)]">#{game.manualRank}</p>
        </div>
        
        <div class="flex items-center gap-2">
          <Badge variant="owned" if={owned}>Possédé</Badge>
          <Badge variant="unowned" if={!owned}>Wishlist</Badge>
        </div>
      </div>
      
      <p class="text-sm text-[var(--color-text-muted)] mt-2">{game.notes}</p>
      
      <div class="flex items-center gap-2 mt-3 flex-wrap">
        {#if game.platform}
          <Badge variant="platform">{game.platform}</Badge>
        {/if}
        {#each game.genres ?? [] as genre}
          <Badge variant="genre">{genre}</Badge>
        {/each}
        {#if game.metascore != null}
          <Badge variant="metascore">{game.metascore}</Badge>
        {/if}
        {#if game.hltbMain}
          <Badge variant="info">{formatMinutes(game.hltbMain)}</Badge>
        {/if}
      </div>
    </div>
    
    <!-- Actions -->
    <div class="flex gap-1">
      <button class="text-[var(--color-text-muted)] hover:text-[var(--color-accent)]" 
              on:click|stopPropagation={onEdit}>
        ✏️
      </button>
      <button class="text-[var(--color-text-muted)] hover:text-[var(--color-accent)]" 
              on:click|stopPropagation={onSyncMetadata}>
        🔄
      </button>
      <button class="text-[var(--color-danger)] hover:text-[var(--color-danger)]" 
              on:click|stopPropagation={onDelete}>
        🗑️
      </button>
    </div>
  </div>
  ```

### Composant `GameForm.svelte` (Modal)
- [ ] `src/presentation/components/GameForm.svelte`
  - Formulaire pour ajouter/éditer un jeu
  - Modal avec overlay
  
  ```svelte
  <script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import Button from './Button.svelte';
    import type { Game, AddGameDTO, UpdateGameDTO } from '../../domain';
    
    export let game: Game | null = null; // null = mode création
    export let onClose: () => void;
    
    const dispatch = createEventDispatcher<{
      save: { dto: AddGameDTO | UpdateGameDTO };
    }>();
    
    let title: string = game?.title ?? '';
    let platform: string = game?.platform ?? '';
    let genres: string = (game?.genres ?? []).join(', ');
    let notes: string = game?.notes ?? '';
    let owned: boolean = game?.owned ?? true;
    
    // Listes de genres/plateformes connues (pour autocomplétion)
    let knownGenres: string[] = [];
    let knownPlatforms: string[] = ['PC', 'PS5', 'PS4', 'Xbox Series X', 'Switch', 'Mobile'];
    
    $: allGenres = [...new Set([...knownGenres, ...genres.split(',').map(g => g.trim()).filter(Boolean)])];
    
    function handleSubmit() {
      const dto: AddGameDTO | UpdateGameDTO = {
        title: title.trim(),
        owned,
        platform: platform.trim() || undefined,
        genres: genres.split(',').map(g => g.trim()).filter(Boolean),
        notes: notes.trim() || undefined,
        ...(game && { id: game.id }),
      };
      dispatch('save', { dto });
      onClose();
    }
    
    function handleCancel() {
      onClose();
    }
  </script>
  
  <!-- Overlay -->
  <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" 
       on:click={handleCancel}>
    <!-- Modal -->
    <div class="bg-[var(--color-surface)] border border-[var(--color-border)] 
                rounded-[var(--radius-lg)] p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
         on:click|stopPropagation>
      <h2 class="text-xl font-bold mb-4">{game ? 'Modifier' : 'Ajouter'} un jeu</h2>
      
      <form class="space-y-4" on:submit|preventDefault={handleSubmit}>
        <!-- Titre -->
        <div>
          <label class="block text-sm font-medium mb-1">Titre *</label>
          <input type="text" bind:value={title} required
                 class="w-full bg-[var(--color-surface-alt)] border border-[var(--color-border)] 
                        rounded-[var(--radius-md)] px-3 py-2 text-[var(--color-text)] 
                        focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]" />
        </div>
        
        <!-- Possédé -->
        <div class="flex items-center gap-2">
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" bind:checked={owned} class="w-4 h-4 accent-[var(--color-accent)]" />
            <span>Possédé</span>
          </label>
        </div>
        
        <!-- Plateforme -->
        <div>
          <label class="block text-sm font-medium mb-1">Plateforme</label>
          <select bind:value={platform} class="w-full bg-[var(--color-surface-alt)] ...">
            <option value="">-- Sélectionner --</option>
            {#each knownPlatforms as p}
              <option value={p}>{p}</option>
            {/each}
          </select>
        </div>
        
        <!-- Genres -->
        <div>
          <label class="block text-sm font-medium mb-1">Genres (séparés par virgule)</label>
          <input type="text" bind:value={genres} placeholder="Action, RPG, Aventure"
                 class="w-full bg-[var(--color-surface-alt)] ..." />
        </div>
        
        <!-- Notes -->
        <div>
          <label class="block text-sm font-medium mb-1">Notes</label>
          <textarea bind:value={notes} rows={3} placeholder="Notes personnelles..."
                    class="w-full bg-[var(--color-surface-alt)] ... resize-none"></textarea>
        </div>
        
        <!-- Actions -->
        <div class="flex justify-end gap-3 mt-6">
          <Button variant="secondary" type="button" on:click={handleCancel}>
            Annuler
          </Button>
          <Button variant="primary" type="submit" disabled={!title.trim()}>
            {game ? 'Sauvegarder' : 'Ajouter'}
          </Button>
        </div>
      </form>
    </div>
  </div>
  ```

### Barre de Filtres
- [ ] `src/presentation/components/FilterBar.svelte`
  - Filtres : recherche texte, plateforme, genre, statut
  - Debounce sur la recherche texte (300ms)
  
  ```svelte
  <script lang="ts">
    import { searchQuery, selectedGenres, selectedPlatforms, showOwnedOnly } from '$lib/stores/ui.store';
    import { ownedGames, unownedGames } from '$lib/stores/games.store';
    import Button from './Button.svelte';
    import Badge from './Badge.svelte';
    
    // Extraire les genres et plateformes uniques des jeux
    $: allGenres = [...new Set([
      ...($ownedGames ?? []).flatMap(g => g.genres ?? []),
      ...($unownedGames ?? []).flatMap(g => g.genres ?? []),
    ])].filter(Boolean).sort();
    
    $: allPlatforms = [...new Set([
      ...($ownedGames ?? []).map(g => g.platform).filter(Boolean),
      ...($unownedGames ?? []).map(g => g.platform).filter(Boolean),
    ])].sort();
    
    // Debounce pour la recherche
    let searchInput: string = '';
    $: {
      const timer = setTimeout(() => {
        searchQuery.set(searchInput);
      }, 300);
      return () => clearTimeout(timer);
    }
  </script>
  
  <div class="bg-[var(--color-surface)] border border-[var(--color-border)] 
              rounded-[var(--radius-md)] p-4">
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
      <!-- Recherche -->
      <div class="md:col-span-2">
        <label class="block text-sm font-medium mb-1">Rechercher</label>
        <input type="text" bind:value={searchInput} placeholder="Rechercher un jeu..."
               class="w-full bg-[var(--color-surface-alt)] ..." />
      </div>
      
      <!-- Plateforme -->
      <div>
        <label class="block text-sm font-medium mb-1">Plateforme</label>
        <select bind:value={$selectedPlatforms} multiple class="w-full bg-[var(--color-surface-alt)] ...">
          <option value="">Toutes</option>
          {#each allPlatforms as p}
            <option value={p}>{p}</option>
          {/each}
        </select>
      </div>
      
      <!-- Statut -->
      <div>
        <label class="block text-sm font-medium mb-1">Statut</label>
        <select bind:value={$showOwnedOnly} class="w-full bg-[var(--color-surface-alt)] ...">
          <option value={false}>Tous</option>
          <option value={true}>Possédés seulement</option>
        </select>
      </div>
    </div>
    
    <!-- Genres (checkboxes) -->
    {#if allGenres.length > 0}
      <div class="mt-4 pt-4 border-t border-[var(--color-border)]">
        <p class="text-sm font-medium mb-2">Genres</p>
        <div class="flex flex-wrap gap-2">
          {#each allGenres as genre}
            <label class="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" 
                     bind:group={$selectedGenres}
                     value={genre}
                     class="accent-[var(--color-accent)]" />
              <Badge variant="genre">{genre}</Badge>
            </label>
          {/each}
        </div>
      </div>
    {/if}
  </div>
  ```

### Vue Classement — `/ranking`
- [ ] `src/routes/ranking/+page.svelte`
  - Affiche le classement final calculé
  - Dropdown pour changer le mode de tri
  
  ```svelte
  <script lang="ts">
    import RankingTable from '$lib/components/RankingTable.svelte';
    import Button from '$lib/components/Button.svelte';
    import { rankedGames, loadRanking, sortMode, sortDirection } from '$lib/stores/ranking.store';
    
    // Charger le classement au montage
    loadRanking();
  </script>
  
  <div class="p-6 space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">Classement Final</h1>
      <Button variant="primary" on:click={loadRanking}>
        ⭐ Recalculer
      </Button>
    </div>
    
    <RankingTable games={$rankedGames} />
  </div>
  ```

- [ ] `src/presentation/components/RankingTable.svelte`
  ```svelte
  <script lang="ts">
    import Badge from './Badge.svelte';
    import type { RankedGame } from '../../domain';
    
    export let rankedGames: RankedGame[];
    
    // Tri local (sans recalcul du ranking)
    $: sortedGames = [...rankedGames].sort((a, b) => {
      // Par défaut : tri par position (classement final)
      return a.position - b.position;
    });
  </script>
  
  <div class="overflow-x-auto">
    <table class="w-full text-left">
      <thead class="text-[var(--color-text-muted)] text-sm">
        <tr class="border-b border-[var(--color-border)]">
          <th class="pb-3 pr-4">#</th>
          <th class="pb-3 pr-4">Titre</th>
          <th class="pb-3 pr-4">Score</th>
          <th class="pb-3 pr-4">Statut</th>
          <th class="pb-3 pr-4">Metascore</th>
          <th class="pb-3 pr-4">Durée</th>
          <th class="pb-3">Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each sortedGames as rankedGame (rankedGame.game.id)}
          <tr class="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-alt)] transition-colors">
            <td class="py-3 pr-4">{rankedGame.position}</td>
            <td class="py-3 pr-4 font-medium">{rankedGame.game.title}</td>
            <td class="py-3 pr-4">{rankedGame.finalScore}</td>
            <td class="py-3 pr-4">
              {#if rankedGame.game.owned}
                <Badge variant="owned">Possédé</Badge>
              {:else}
                <Badge variant="unowned">Wishlist</Badge>
              {/if}
            </td>
            <td class="py-3 pr-4">
              {#if rankedGame.game.metascore != null}
                <Badge variant="metascore">{rankedGame.game.metascore}</Badge>
              {/if}
            </td>
            <td class="py-3 pr-4">
              {#if rankedGame.game.hltbMain}
                <Badge variant="info">
                  {Math.floor(rankedGame.game.hltbMain / 60)}h
                </Badge>
              {/if}
            </td>
            <td class="py-3">
              <div class="flex gap-2">
                <a href="/games" class="text-[var(--color-accent)] hover:underline">Voir</a>
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
    
    {#if rankedGames.length === 0}
      <p class="text-center text-[var(--color-text-muted)] mt-8">
        Aucun jeu. Ajoutez-en un pour voir le classement.
      </p>
    {/if}
  </div>
  ```

### Gestion des Actions dans la Vue Games
- [ ] `src/routes/games/+page.svelte` — Gérer les actions
  ```svelte
  <script lang="ts">
    import GameList from '$lib/components/GameList.svelte';
    import FilterBar from '$lib/components/FilterBar.svelte';
    import GameForm from '$lib/components/GameForm.svelte';
    import { TauriGameService } from '../../infrastructure/tauri/TauriGameService';
    import { ownedGames, unownedGames, loadGames } from '$lib/stores/games.store';
    import { addNotification } from '$lib/stores/notifications.store';
    
    let showGameForm = false;
    let editingGame: Game | null = null;
    
    async function handleAddGame() {
      showGameForm = true;
      editingGame = null;
    }
    
    async function handleEditGame(game: Game) {
      showGameForm = true;
      editingGame = game;
    }
    
    async function handleDeleteGame(id: string) {
      if (confirm('Voulez-vous vraiment supprimer ce jeu ?')) {
        try {
          await TauriGameService.deleteGame(id);
          await loadGames();
          addNotification('Jeu supprimé', 'success');
        } catch (err) {
          addNotification('Erreur lors de la suppression', 'error');
          console.error(err);
        }
      }
    }
    
    async function handleReorderOwned(orderedIds: string[]) {
      try {
        await TauriGameService.reorderGames({ owned: true, orderedIds });
        await loadGames();
      } catch (err) {
        addNotification('Erreur lors du réordonnancement', 'error');
        console.error(err);
      }
    }
    
    async function handleReorderUnowned(orderedIds: string[]) {
      try {
        await TauriGameService.reorderGames({ owned: false, orderedIds });
        await loadGames();
      } catch (err) {
        addNotification('Erreur lors du réordonnancement', 'error');
        console.error(err);
      }
    }
    
    async function handleSyncMetadata(game: Game) {
      try {
        // Pour l'instant, sync avec RAWG par défaut
        await TauriGameService.syncMetadata({
          gameId: game.id,
          provider: 'rawg',
        });
        await loadGames();
        addNotification('Métadonnées synchronisées', 'success');
      } catch (err) {
        addNotification('Erreur lors de la synchronisation', 'error');
        console.error(err);
      }
    }
    
    async function handleSaveGame(dto: AddGameDTO | UpdateGameDTO) {
      try {
        if ('id' in dto) {
          await TauriGameService.updateGame(dto as UpdateGameDTO);
          addNotification('Jeu mis à jour', 'success');
        } else {
          await TauriGameService.addGame(dto as AddGameDTO);
          addNotification('Jeu ajouté', 'success');
        }
        await loadGames();
        showGameForm = false;
      } catch (err) {
        addNotification('Erreur lors de la sauvegarde', 'error');
        console.error(err);
      }
    }
  </script>
  
  <!-- Modale GameForm -->
  {#if showGameForm}
    <GameForm
      game={editingGame}
      onClose={() => { showGameForm = false; editingGame = null; }}
      on:save={handleSaveGame}
    />
  {/if}
  
  <!-- Contenu principal -->
  <div class="p-6 space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">Mes jeux</h1>
      <Button variant="primary" on:click={handleAddGame}>
        + Ajouter un jeu
      </Button>
    </div>
    
    <FilterBar />
    
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <h2 class="text-lg font-semibold mb-3 flex items-center gap-2">
          Possédés
          <Badge variant="owned">{($ownedGames ?? []).length}</Badge>
        </h2>
        <GameList
          games={$ownedGames ?? []}
          owned={true}
          onReorder={handleReorderOwned}
          onDelete={handleDeleteGame}
          onEdit={handleEditGame}
          onSyncMetadata={handleSyncMetadata}
        />
      </div>
      
      <div>
        <h2 class="text-lg font-semibold mb-3 flex items-center gap-2">
          Wishlist
          <Badge variant="unowned">{($unownedGames ?? []).length}</Badge>
        </h2>
        <GameList
          games={$unownedGames ?? []}
          owned={false}
          onReorder={handleReorderUnowned}
          onDelete={handleDeleteGame}
          onEdit={handleEditGame}
          onSyncMetadata={handleSyncMetadata}
        />
      </div>
    </div>
  </div>
  ```

### Styles SortableJS
- [ ] `src/presentation/styles/sortable.css`
  ```css
  .sortable-ghost {
    opacity: 0.5;
    background: var(--color-surface-alt);
    border: 2px dashed var(--color-border);
  }
  
  .sortable-chosen {
    background: var(--color-surface-alt);
    border: 2px solid var(--color-accent);
  }
  
  .sortable-drag {
    cursor: grabbing;
  }
  ```

---

## ❌ Out of Scope

- [ ] Aucune page settings (Phase 08)
- [ ] Aucune fonctionnalité de backup/import depuis l'UI (Phase 08)
- [ ] Aucune liste des backups (Phase 08)
- [ ] Aucune configuration des clés API (Phase 08)
- [ ] Aucune animation complexe
- [ ] Aucune virtualisation des listes (évolution future si > 500 jeux)
- [ ] Aucune synchronisation automatique
- [ ] Aucune gestion des erreurs réseau avancée

---

## 👥 Personas / Users

| Persona | Besoin | Fréquence | Impact |
|---------|--------|-----------|--------|
| **Utilisateur Final** | Ajouter des jeux à sa backlog | Daily | Critical |
| **Utilisateur Final** | Réordonner ses jeux par drag & drop | Often | Critical |
| **Utilisateur Final** | Filtrer ses jeux par genre/plateforme | Often | High |
| **Utilisateur Final** | Voir le classement final calculé | Often | High |
| **Utilisateur Final** | Enrichir ses jeux avec des métadonnées | Sometimes | Medium |

---

## 🔄 User Flows

### Flow 1 : Ajouter un jeu
```
1. Utilisateur clique sur "+ Ajouter un jeu"
2. Modale GameForm s'ouvre
3. Utilisateur remplit les champs (titre obligatoire)
4. Utilisateur clique sur "Ajouter"
5. Jeu est ajouté avec le bon manualRank (dernier + 1)
6. Notification "Jeu ajouté" s'affiche
7. Modale se ferme
8. Nouveau jeu apparaît dans la liste correspondante
```

### Flow 2 : Réordonner par drag & drop
```
1. Utilisateur clique et maintient sur la poignée ≡ d'un GameCard
2. GameCard passe en mode "drag"
3. Utilisateur déplace le GameCard dans la liste
4. Utilisateur relâche la souris
5. Le jeu est déplacé à la nouvelle position
6. Les manualRank sont recalculés automatiquement
7. Les changements sont persisters
```

### Flow 3 : Filtrer les jeux
```
1. Utilisateur tape "Elden" dans la recherche
2. Après 300ms de debounce, la liste est filtrée
3. Seuls les jeux contenant "Elden" dans le titre s'affichent
4. Utilisateur sélectionne "PS5" dans le filtre plateforme
5. La liste est filtrée par titre ET plateforme
```

### Flow 4 : Voir le classement
```
1. Utilisateur navigue vers /ranking
2. La page classement se charge
3. CalculateRankingUseCase est appelé
4. Les jeux sont affichés triés par score final
5. Utilisateur voit quel jeu a la plus haute priorité
```

### Flow 5 : Synchroniser les métadonnées
```
1. Utilisateur clique sur 🔄 sur un GameCard
2. SyncMetadataUseCase est appelé avec le provider RAWG
3. Les métadonnées sont récupérées depuis RAWG
4. Le jeu est mis à jour avec les nouvelles informations
5. Notification "Métadonnées synchronisées" s'affiche
6. Le GameCard est mis à jour avec les nouvelles infos
```

---

## 🏗️ Data Model

**Aucun nouveau type** — utilise les types existants du domaine et de l'application.

---

## 🔌 Intégrations Externes

| Librairie | Usage | Version |
|-----------|-------|---------|
| `sortablejs` | Drag & drop | Latest |
| `@tauri-apps/api` | Appels Tauri | Latest |

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] Ajout d'un jeu fonctionne et apparaît dans la bonne liste
- [ ] Suppression retire le jeu et **renumérote correctement** les manualRank
- [ ] Drag & drop **réordonne** et persiste le nouvel ordre
- [ ] Filtres (recherche, plateforme, genre, statut) **réduisent** les listes affichées
- [ ] Vue classement affiche tous les jeux **dans le bon ordre** (algorithme de ranking)
- [ ] Bouton "Recalculer" recalcule et affiche le classement
- [ ] Formulaire valide les champs requis avant soumission
- [ ] Bouton Sync trigger la synchronisation des métadonnées

### Technique
- [ ] Drag & drop avec SortableJS en mode **minimal** (pas d'animations complexes)
- [ ] **Ne pas** synchroniser les deux listes entre elles (chaque liste est indépendante)
- [ ] Filtres appliqués **côté client** (pas de requête serveur)
- [ ] Tri du classement **côté client** après calcul serveur
- [ ] Tous les appels Tauri passent par `TauriGameService`

### UI/UX
- [ ] Design cohérent avec le design system
- [ ] Feedback visuel clair pour les actions (loading, success, error)
- [ ] Drag & drop **intuitif** et **robuste**
- [ ] Mobile-friendly (même si desktop-first)
- [ ] Accessibilité : focus, keyboard navigation

### Tests
- [ ] Tests manuels obligatoires (pas de tests Vitest pour la UI dans cette phase)
- [ ] Vérifier tous les user flows ci-dessus

---

## ⚠️ Contraintes Techniques

- **Drag & Drop** :
  - Commencer **simple** (pas de multi-list sync, pas de virtualisation)
  - Prioriser la **robustesse** sur les animations
  - **Ne pas** bloquer l'UI pendant le drag
  - Mettre à jour `manualRank` basé sur la position dans la liste
- **Filtres** :
  - Toujours **conserver l'ordre manuel** après filtrage
  - Debounce la recherche texte (300ms)
- **Classement** :
  - **Ne JAMAIS** recalculer l'algorithme côté client (toujours appeler le use case)
  - Permettre un **tri local** (par position, titre, metascore, etc.) sans recalcul
- **Accessibilité** :
  - Focus visible sur tous les éléments interactifs
  - Navigation clavier possible
  - Labels clairs pour tous les formulaires

---

## 📅 Planning & Dépendances

### Dépendances
- ✅ **Phase 00** (Bootstrap) — structure du projet
- ✅ **Phase 01** (Domain Layer) — entités et ranking service
- ✅ **Phase 02** (Persistence Layer) — repository
- ✅ **Phase 03** (Application Use Cases) — use cases
- ✅ **Phase 06** (UI Foundation) — design system, stores, Tauri commands

### Bloque
- ✅ **Phase 08** (UI Settings) — peut commencer une fois que cette phase est mergée

### Parallélisation
- ❌ **Ne peut PAS être parallélisée** avec Phase 06 (dépend de la fondation UI)
- ❌ **Ne peut PAS être parallélisée** avec Phase 08 (la sidebar est modifiée dans cette phase)

### Estimation
- **Complexité** : Élevée (beaucoup de composants, interactions complexes)
- **Temps estimé** : 8-12 heures
- **Nombre de commits** : 12-15
- **Priorité des tests** : Moyenne (vérification manuelle suffisante)

---

## 📚 Références

- `.ia/development.md` — Drag & drop guidelines
- `.ia/ranking-rules.md` — Algorithme de ranking
- `.ia/architecture.md` — Structure des couches
- [SortableJS Documentation](https://sortablejs.github.io/Sortable/)

---

## 🎯 Next Steps

Une fois cette phase complétée et mergée sur `main` :
1. Créer une branche `phase/08-ui-settings`
2. Commencer **Phase 08 : UI Settings** (backup, export, clés API)

**À ce stade, NextGame est en v0.9 (presque complet, il manque seulement les settings)**

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
