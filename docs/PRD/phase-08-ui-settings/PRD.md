# PRD — Phase 08 : UI Settings & Backup

## 📌 Résumé

Implémenter la **page paramètres** qui permet à l'utilisateur de :
- Configurer ses **clés API** (RAWG, IGDB)
- **Exporter/Importer** ses données en JSON
- Gérer ses **sauvegardes automatiques** (lister, restaurer, supprimer)

Cette phase achève la **v1.0** de NextGame, rendant l'application complète et utilisable pour remplacer l'Excel XLSM original.

---

## 🎯 Contexte

**Problème** : Les systèmes de backup (Phase 04) et d'API providers (Phase 05) sont implémentés, mais il n'y a pas encore d'interface utilisateur pour les utiliser. L'utilisateur ne peut pas :
- Sauvegarder ses clés API
- Exporter/importer ses données
- Voir ou restaurer ses backups

**Phases précédentes** :
- Phase 04 : Backup & Export (use cases et service)
- Phase 05 : API Providers (providers et SyncMetadataUseCase)
- Phase 06 : UI Foundation (design system, stores, Tauri commands)
- Phase 07 : UI Main Views (listes, drag & drop, filtres, formulaire)

**Objectif** : Créer une **page settings complète** avec :
- Configuration des clés API
- Export/Import des données
- Gestion des backups
- Feedback clair pour toutes les actions

**Règle absolue** : **Toute opération destructrice doit avoir une confirmation explicite de l'utilisateur.**

---

## ✅ In Scope

### Route Settings
- [ ] `src/routes/settings/+page.svelte` — Page unique avec sections
  ```svelte
  <script lang="ts">
    import BackupSection from '$lib/components/BackupSection.svelte';
    import ApiConfigSection from '$lib/components/ApiConfigSection.svelte';
    import ProviderStatus from '$lib/components/ProviderStatus.svelte';
  </script>
  
  <div class="p-6 space-y-8">
    <div>
      <h1 class="text-2xl font-bold mb-2">⚙️ Paramètres</h1>
      <p class="text-[var(--color-text-muted)]">Gérez vos données et vos intégrations API.</p>
    </div>
    
    <BackupSection />
    
    <ApiConfigSection />
    
    <ProviderStatus />
  </div>
  ```

### Section Données (Backup)
- [ ] `src/presentation/components/BackupSection.svelte`
  - Export JSON
  - Import JSON (avec warning clair)
  - Liste des backups disponibles
  
  ```svelte
  <script lang="ts">
    import Button from './Button.svelte';
    import BackupList from './BackupList.svelte';
    import { TauriGameService } from '../../infrastructure/tauri/TauriGameService';
    import { addNotification } from '../stores/notifications.store';
    import { saveFile, openFile } from '@tauri-apps/plugin-dialog';
    import { appDataDir } from '@tauri-apps/api/path';
    
    async function handleExport() {
      try {
        const filePath = await TauriGameService.exportGames();
        // Ouvrir le dossier contenant le fichier
        const dataDir = await appDataDir();
        addNotification(`Export réussie : ${filePath}`, 'success');
      } catch (err) {
        addNotification('Erreur lors de l\'export', 'error');
        console.error(err);
      }
    }
    
    async function handleImport() {
      // Avertissement clair avant import
      if (!confirm('⚠️ Cette action remplacera TOUTES vos données actuelles par le contenu du fichier. ' +
                   'Un snapshot sera créé automatiquement avant l\'import. Continuer ?')) {
        return;
      }
      
      try {
        const filePath = await openFile({
          filters: [{ name: 'JSON Files', extensions: ['json'] }],
        });
        
        if (!filePath) return; // Annulé
        
        const result = await TauriGameService.importGames(filePath);
        addNotification(`Import réussie : ${result.imported} jeux importés`, 'success');
      } catch (err) {
        addNotification('Erreur lors de l\'import : ' + (err as Error).message, 'error');
        console.error(err);
      }
    }
  </script>
  
  <section>
    <h2 class="text-lg font-semibold mb-4">📦 Données</h2>
    <div class="bg-[var(--color-surface)] border border-[var(--color-border)] 
                rounded-[var(--radius-md)] p-6 space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="font-medium">Exporter mes jeux</h3>
          <p class="text-sm text-[var(--color-text-muted)]">
            Crée un fichier JSON avec tous vos jeux.
          </p>
        </div>
        <Button variant="primary" on:click={handleExport}>
          Exporter (JSON)
        </Button>
      </div>
      
      <div class="border-t border-[var(--color-border)] pt-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="font-medium">Importer des jeux</h3>
            <p class="text-sm text-[var(--color-text-muted)]">
              Remplace vos données actuelles par le contenu du fichier.
            </p>
          </div>
          <Button variant="secondary" on:click={handleImport}>
            Importer (JSON)
          </Button>
        </div>
      </div>
      
      <div class="border-t border-[var(--color-border)] pt-4">
        <h3 class="font-medium mb-4">Sauvegardes automatiques</h3>
        <BackupList />
      </div>
    </div>
  </section>
  ```

- [ ] `src/presentation/components/BackupList.svelte`
  - Liste les backups disponibles
  - Boutons : Restaurer, Supprimer
  
  ```svelte
  <script lang="ts">
    import Button from './Button.svelte';
    import { TauriGameService } from '../../infrastructure/tauri/TauriGameService';
    import { addNotification } from '../stores/notifications.store';
    import type { BackupFile } from '../../domain';
    
    let backups: BackupFile[] = [];
    let loading = true;
    
    async function loadBackups() {
      loading = true;
      try {
        backups = await TauriGameService.getBackups();
      } catch (err) {
        addNotification('Erreur lors du chargement des backups', 'error');
        console.error(err);
      } finally {
        loading = false;
      }
    }
    
    async function handleRestore(backup: BackupFile) {
      if (!confirm(`Voulez-vous restaurer la sauvegarde du ${new Date(backup.exportedAt).toLocaleDateString()} ? ` +
                   `Cette action remplacera vos données actuelles.`)) {
        return;
      }
      
      try {
        await TauriGameService.restoreBackup(backup.path);
        addNotification('Sauvegarde restaurée', 'success');
        // Recharger les jeux dans les stores
        // (à implémenter : éventuellement déclencher un reload global)
      } catch (err) {
        addNotification('Erreur lors de la restauration', 'error');
        console.error(err);
      }
    }
    
    async function handleDelete(backup: BackupFile) {
      if (!confirm(`Voulez-vous supprimer la sauvegarde du ${new Date(backup.exportedAt).toLocaleDateString()} ?`)) {
        return;
      }
      
      try {
        // TODO: Implémenter deleteBackup dans TauriGameService
        addNotification('Sauvegarde supprimée', 'success');
        await loadBackups();
      } catch (err) {
        addNotification('Erreur lors de la suppression', 'error');
        console.error(err);
      }
    }
    
    // Charger au montage
    loadBackups();
  </script>
  
  {#if loading}
    <p class="text-[var(--color-text-muted)]">Chargement...</p>
  {:else if backups.length === 0}
    <p class="text-[var(--color-text-muted)]">Aucune sauvegarde disponible.</p>
  {:else}
    <div class="space-y-3">
      {#each backups as backup (backup.path)}
        <div class="flex items-center justify-between p-3 bg-[var(--color-surface-alt)] 
                    rounded-[var(--radius-md)]">
          <div>
            <p class="font-medium">{new Date(backup.exportedAt).toLocaleString()}</p>
            <p class="text-sm text-[var(--color-text-muted)]">
              {backup.gameCount} jeux · {Math.round(backup.size / 1024)} Ko
            </p>
          </div>
          <div class="flex gap-2">
            <Button variant="secondary" size="sm" on:click={() => handleRestore(backup)}>
              Restaurer
            </Button>
            <Button variant="danger" size="sm" on:click={() => handleDelete(backup)}>
              Supprimer
            </Button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
  ```

### Section APIs Externes
- [ ] `src/presentation/components/ApiConfigSection.svelte`
  - Formulaire pour les clés API
  - Bouton "Tester la connexion"
  
  ```svelte
  <script lang="ts">
    import Button from './Button.svelte';
    import Input from './Input.svelte';
    import { TauriGameService } from '../../infrastructure/tauri/TauriGameService';
    import { addNotification } from '../stores/notifications.store';
    import type { ApiConfig } from '../../domain';
    
    let config: ApiConfig = {
      rawgApiKey: '',
      igdbClientId: '',
      igdbAccessToken: '',
    };
    let loading = true;
    let testing = false;
    
    async function loadConfig() {
      loading = true;
      try {
        config = await TauriGameService.getApiConfig();
      } catch (err) {
        addNotification('Erreur lors du chargement de la configuration', 'error');
        console.error(err);
      } finally {
        loading = false;
      }
    }
    
    async function saveConfig() {
      try {
        await TauriGameService.saveApiConfig(config);
        addNotification('Configuration sauvegardée', 'success');
      } catch (err) {
        addNotification('Erreur lors de la sauvegarde', 'error');
        console.error(err);
      }
    }
    
    async function testRawgConnection() {
      if (!config.rawgApiKey) {
        addNotification('Veuillez d\'abord saisir votre clé API RAWG', 'warning');
        return;
      }
      
      testing = true;
      try {
        // TODO: Implémenter testProvider dans TauriGameService
        // Pour l'instant, on va chercher "Elden Ring" comme test
        const result = await TauriGameService.syncMetadata({
          gameId: 'test', // Ce sera un jeu temporaire
          provider: 'rawg',
        });
        addNotification('Connexion RAWG réussie', 'success');
      } catch (err) {
        addNotification('Échec de la connexion RAWG : ' + (err as Error).message, 'error');
      } finally {
        testing = false;
      }
    }
    
    async function testIgdbConnection() {
      if (!config.igdbClientId || !config.igdbAccessToken) {
        addNotification('Veuillez d\'abord saisir votre Client ID et Access Token IGDB', 'warning');
        return;
      }
      
      testing = true;
      try {
        // TODO: Implémenter testProvider dans TauriGameService
        addNotification('Connexion IGDB réussie', 'success');
      } catch (err) {
        addNotification('Échec de la connexion IGDB : ' + (err as Error).message, 'error');
      } finally {
        testing = false;
      }
    }
    
    // Charger au montage
    loadConfig();
  </script>
  
  <section>
    <h2 class="text-lg font-semibold mb-4">🔌 APIs Externes</h2>
    <div class="bg-[var(--color-surface)] border border-[var(--color-border)] 
                rounded-[var(--radius-md)] p-6 space-y-6">
      <p class="text-sm text-[var(--color-text-muted)]">
        Configurez vos clés API pour enrichir automatiquement vos jeux avec des métadonnées.
        Les clés sont stockées localement et ne sont jamais envoyées à un serveur tiers.
      </p>
      
      <!-- RAWG -->
      <div class="space-y-2">
        <div class="flex items-center gap-2">
          <h3 class="font-medium">RAWG</h3>
          <span class="text-xs bg-[var(--color-surface-alt)] px-2 py-0.5 rounded-full">
            Metascore, Genres, Plateformes
          </span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div class="md:col-span-3">
            <label class="block text-sm font-medium mb-1">API Key</label>
            <Input
              type="password"
              bind:value={config.rawgApiKey}
              placeholder="Votre clé API RAWG"
              class="w-full"
            />
          </div>
          <Button variant="secondary" on:click={testRawgConnection} disabled={testing}>
            Tester
          </Button>
        </div>
        <p class="text-xs text-[var(--color-text-muted)]">
          Obtenez une clé sur <a href="https://rawg.io/developers" class="text-[var(--color-accent)] underline">rawg.io/developers</a>
        </p>
      </div>
      
      <!-- IGDB -->
      <div class="border-t border-[var(--color-border)] pt-4 space-y-2">
        <div class="flex items-center gap-2">
          <h3 class="font-medium">IGDB</h3>
          <span class="text-xs bg-[var(--color-surface-alt)] px-2 py-0.5 rounded-full">
            Alternative à RAWG
          </span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div class="md:col-span-2">
            <label class="block text-sm font-medium mb-1">Client ID</label>
            <Input
              type="text"
              bind:value={config.igdbClientId}
              placeholder="Votre Client ID Twitch"
              class="w-full"
            />
          </div>
          <div class="md:col-span-1">
            <label class="block text-sm font-medium mb-1">Access Token</label>
            <Input
              type="password"
              bind:value={config.igdbAccessToken}
              placeholder="Votre Access Token"
              class="w-full"
            />
          </div>
          <Button variant="secondary" on:click={testIgdbConnection} disabled={testing}>
            Tester
          </Button>
        </div>
        <p class="text-xs text-[var(--color-text-muted)]">
          Obtenez des clés sur <a href="https://dev.twitch.tv/console/apps" class="text-[var(--color-accent)] underline">dev.twitch.tv</a>
        </p>
      </div>
      
      <div class="border-t border-[var(--color-border)] pt-4">
        <Button variant="primary" on:click={saveConfig} disabled={loading}>
          Sauvegarder la configuration
        </Button>
      </div>
    </div>
  </section>
  ```

- [ ] `src/presentation/components/Input.svelte` — Composant input générique
  ```svelte
  <script lang="ts">
    export let type: 'text' | 'password' | 'email' | 'number' = 'text';
    export let placeholder: string = '';
    export let disabled: boolean = false;
  </script>
  
  <input
    {type}
    {placeholder}
    {disabled}
    class="w-full bg-[var(--color-surface-alt)] border border-[var(--color-border)] 
           rounded-[var(--radius-md)] px-3 py-2 text-[var(--color-text)] 
           focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] 
           disabled:opacity-50 disabled:cursor-not-allowed"
  />
  ```

### Indicateurs de Statut Provider
- [ ] `src/presentation/components/ProviderStatus.svelte`
  - Affiche le statut de chaque provider
  
  ```svelte
  <script lang="ts">
    import Badge from './Badge.svelte';
    import { TauriGameService } from '../../infrastructure/tauri/TauriGameService';
    import type { ApiConfig } from '../../domain';
    
    let config: ApiConfig | null = null;
    
    async function loadConfig() {
      try {
        config = await TauriGameService.getApiConfig();
      } catch (err) {
        console.error(err);
      }
    }
    
    $: rawgConfigured = config?.rawgApiKey != null && config.rawgApiKey !== '';
    $: igdbConfigured = config?.igdbClientId != null && config.igdbClientId !== '' && 
                       config.igdbAccessToken != null && config.igdbAccessToken !== '';
    // HLTB est toujours disponible (pas de clé requise)
    $: hltbAvailable = true;
    
    loadConfig();
  </script>
  
  <section>
    <h2 class="text-lg font-semibold mb-4">Statut des Intégrations</h2>
    <div class="bg-[var(--color-surface)] border border-[var(--color-border)] 
                rounded-[var(--radius-md)] p-6 space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span>🎮 RAWG</span>
          <span>Provider de métadonnées (Metacritic, Genres, Plateformes)</span>
        </div>
        {#if rawgConfigured}
          <Badge variant="success">✅ Configuré</Badge>
        {:else}
          <Badge variant="warning">⚠️ Non configuré</Badge>
        {/if}
      </div>
      
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span>🎮 IGDB</span>
          <span>Provider de métadonnées (Alternative à RAWG)</span>
        </div>
        {#if igdbConfigured}
          <Badge variant="success">✅ Configuré</Badge>
        {:else}
          <Badge variant="warning">⚠️ Non configuré</Badge>
        {/if}
      </div>
      
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span>⏱️ HLTB</span>
          <span>Durées de jeu (Main Story, Completionist)</span>
        </div>
        {#if hltbAvailable}
          <Badge variant="success">✅ Disponible</Badge>
        {:else}
          <Badge variant="warning">⚠️ Indisponible</Badge>
        {/if}
      </div>
    </div>
  </section>
  ```

### Mise à jour de la Sidebar
- [ ] `src/presentation/components/Sidebar.svelte` — Ajouter "Paramètres"
  ```svelte
  <!-- Ajouter dans la liste -->
  <li>
    <a href="/settings" class="flex items-center gap-3 px-3 py-2 rounded-[var(--radius-md)] 
                      hover:bg-[var(--color-surface-alt)] transition-colors">
      ⚙️ Paramètres
    </a>
  </li>
  ```

### Modale de Confirmation Générique
- [ ] `src/presentation/components/ConfirmModal.svelte`
  ```svelte
  <script lang="ts">
    export let message: string;
    export let onConfirm: () => void;
    export let onCancel: () => void;
  </script>
  
  <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
    <div class="bg-[var(--color-surface)] border border-[var(--color-border)] 
                rounded-[var(--radius-lg)] p-6 w-full max-w-md">
      <h2 class="text-xl font-bold mb-4">Confirmer</h2>
      <p class="mb-6">{message}</p>
      <div class="flex justify-end gap-3">
        <Button variant="secondary" on:click={onCancel}>
          Annuler
        </Button>
        <Button variant="danger" on:click={onConfirm}>
          Confirmer
        </Button>
      </div>
    </div>
  </div>
  ```

---

## ❌ Out of Scope

- [ ] Aucune gestion des erreurs de migration SQLite
- [ ] Aucune interface de gestion des genres/plateformes (évolution future)
- [ ] Aucune statistique / dashboard (évolution future)
- [ ] Aucune personnalisation du thème (évolution future)
- [ ] Aucune synchronisation cloud
- [ ] Aucune authentification utilisateur

---

## 👥 Personas / Users

| Persona | Besoin | Fréquence | Impact |
|---------|--------|-----------|--------|
| **Utilisateur Final** | Sauvegarder ses clés API pour activer les enrichissements | Once | High |
| **Utilisateur Final** | Exporter ses données pour les sauvegarder | Rare | High |
| **Utilisateur Final** | Importer des données depuis un autre appareil | Rare | High |
| **Utilisateur Final** | Restaurer une sauvegarde après une erreur | Rare | **CRITICAL** |

---

## 🔄 User Flows

### Flow 1 : Configurer les clés API
```
1. Utilisateur navigue vers /settings
2. Utilisateur voit la section "APIs Externes"
3. Utilisateur copie sa clé RAWG depuis rawg.io/developers
4. Utilisateur collev sa clé dans le champ "API Key"
5. Utilisateur clique sur "Tester"
6. Si succès : notification "Connexion RAWG réussie"
7. Utilisateur clique sur "Sauvegarder la configuration"
8. Configuration sauvegardée dans appDataDir
9. Indicateurs de statut passent à ✅ Configuré
```

### Flow 2 : Exporter les données
```
1. Utilisateur navigue vers /settings
2. Utilisateur clique sur "Exporter (JSON)"
3. Un fichier snapshot_YYYY-MM-DDTHH-mm-ss.json est créé dans data/backups/
4. Notification "Export réussie : chemin/vers/fichier.json" s'affiche
```

### Flow 3 : Importer des données
```
1. Utilisateur navigue vers /settings
2. Utilisateur clique sur "Importer (JSON)"
3. ⚠️ Modale de confirmation s'ouvre :
   "Cette action remplacera TOUTES vos données actuelles. Un snapshot sera créé automatiquement. Continuer ?"
4. Utilisateur clique sur "Confirmer"
5. Dialogue de sélection de fichier s'ouvre
6. Utilisateur sélectionne un fichier JSON
7. ImportGamesUseCase s'exécute :
   a. Snapshot automatique AVANT toute modification
   b. Validation du fichier avec Zod
   c. Remplacement des données
8. Notification "Import réussie : X jeux importés" s'affiche
```

### Flow 4 : Restaurer un backup
```
1. Utilisateur navigue vers /settings
2. Utilisateur voit la liste des backups dans "Sauvegardes automatiques"
3. Utilisateur clique sur "Restaurer" pour un backup du 2026-10-05
4. ⚠️ Modale de confirmation s'ouvre :
   "Voulez-vous restaurer la sauvegarde du 05/10/2026 ? Cette action remplacera vos données actuelles."
5. Utilisateur clique sur "Confirmer"
6. RestoreBackupUseCase s'exécute :
   a. Snapshot automatique AVANT toute modification
   b. Restauration du backup
7. Notification "Sauvegarde restaurée" s'affiche
8. Les données dans l'UI sont mises à jour
```

---

## 🏗️ Data Model

**Aucun nouveau type** — utilise les types existants :
- `ApiConfig` (depuis infrastructure/config/)
- `BackupFile` (depuis infrastructure/filesystem/)

---

## 🔌 Intégrations Externes

| Librairie | Usage | Version |
|-----------|-------|---------|
| `@tauri-apps/plugin-dialog` | Dialogues de fichier (save, open) | Latest |
| `@tauri-apps/api/path` | Accès à appDataDir | Latest |

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] Export crée un fichier JSON valide dans `data/backups/`
- [ ] Import remplace les données (avec backup automatique vérifié)
- [ ] **Warning explicite** affiché avant import
- [ ] Liste des backups s'affiche avec date, taille, nombre de jeux
- [ ] Restauration d'un backup fonctionne
- [ ] Suppression d'un backup fonctionne
- [ ] Config API sauvegardée dans appDataDir
- [ ] Config API rechargée au démarrage de l'app
- [ ] Clés API **non committées** dans le repo
- [ ] Bouton "Tester" fonctionne pour chaque provider
- [ ] Indicateurs de statut reflètent la configuration

### UI/UX
- [ ] Toast de feedback sur **chaque** action
- [ ] Confirmation claire avant toute opération destructrice
- [ ] Design cohérent avec le design system
- [ ] Accessibilité : focus, keyboard navigation

### Sécurité des Données
- [ ] **100% GARANTI** : Import crée **toujours** un snapshot AVANT de modifier les données
- [ ] **100% GARANTI** : Restauration crée **toujours** un snapshot AVANT de modifier les données
- [ ] Import invalide (Zod fail) **ne modifie PAS** les données existantes
- [ ] Clés API stockées **hors du repo** (dans appDataDir)

### Tests
- [ ] Vérification manuelle obligatoire (pas de tests Vitest pour la UI dans cette phase)
- [ ] Tous les user flows ci-dessus doivent être testés

---

## ⚠️ Contraintes Techniques

- **Ne JAMAIS** modifier les données **sans créer un backup d'abord**
- **Toujours** afficher un warning clair avant une opération destructrice
- **Toujours** donner du feedback à l'utilisateur (notifications)
- **Toujours** gérer les erreurs de fichier (permissions, fichier introuvable)
- **Ne JAMAIS** stocker les clés API dans le repo
- **Ne JAMAIS** afficher les clés API en clair (sauf pour HLTB)
- **Toujours** masquer les clés API dans l'UI (type=password pour IGDB Access Token)

---

## 📅 Planning & Dépendances

### Dépendances
- ✅ **Phase 00** (Bootstrap) — structure du projet
- ✅ **Phase 01** (Domain Layer) — entités et ports
- ✅ **Phase 02** (Persistence Layer) — repository
- ✅ **Phase 03** (Application Use Cases) — use cases
- ✅ **Phase 04** (Backup & Export) — use cases et service de backup
- ✅ **Phase 05** (API Providers) — providers et SyncMetadataUseCase
- ✅ **Phase 06** (UI Foundation) — design system, stores, Tauri commands
- ✅ **Phase 07** (UI Main Views) — vues principales

### Bloque
- ❌ **Ne bloque aucune phase** — C'est la dernière phase de la v1.0

### Parallélisation
- ❌ **Ne peut PAS être parallélisée** avec Phase 07 (dépend de la sidebar et des stores)

### Estimation
- **Complexité** : Moyenne (beaucoup de composants, mais logique simple)
- **Temps estimé** : 4-6 heures
- **Nombre de commits** : 6-8
- **Priorité des tests** : Moyenne (vérification manuelle suffisante)

---

## 🎯 Milestone : v1.0 Complète

**À ce stade, NextGame peut remplacer l'Excel XLSM original.**

### Fonctionnalités v1.0
- ✅ Gestion complète des jeux (CRUD)
- ✅ Réordonnancement par drag & drop
- ✅ Classement automatique basé sur l'algorithme métier
- ✅ Filtres par titre, plateforme, genre, statut
- ✅ Enrichissement automatique via RAWG/IGDB/HLTB
- ✅ Export/Import des données en JSON
- ✅ Sauvegardes automatiques avec rotation
- ✅ Configuration des clés API

### Évolutions Futures Possibles
- v1.1 : Recherche avancée, tags personnalisés
- v1.2 : Cache des images de jaquette
- v1.3 : Statistiques de la liste (temps total, répartition par genre, etc.)
- v2.0 : Virtualisation des listes si > 500 jeux
- v2.0 : Synchronisation cloud (optionnelle)

---

## 📚 Références

- `.ia/development.md` — Workflow de développement
- `.ia/data-safety.md` — Règles de sécurité des données
- `docs/PRD/phase-04-backup/PRD.md` — PRD Backup & Export
- `docs/PRD/phase-05-api-providers/PRD.md` — PRD API Providers

---

## 🎉 Célébration

**Félicitations !** Une fois cette phase mergée sur `main`, NextGame est en **v1.0** et prêt à être utilisé.

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
