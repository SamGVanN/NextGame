# Phase 08 — UI Settings & Backup

## Contexte

Les vues principales sont fonctionnelles (Phase 07 mergée).
Les systèmes de backup et d'API providers sont implémentés (Phases 04 et 05 mergées).
Cette phase ajoute la page paramètres : gestion des clés API, export/import, et backups.

**Branche :** `phase/08-ui-settings`
**Dépend de :** Phases 04 + 05 + 07 mergées sur `main`

---

## Objectif

L'utilisateur peut configurer ses clés API, exporter/importer ses données et gérer ses sauvegardes depuis l'interface.

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/api-providers.md`
- `docs/data-backup.md`

---

## Livrables attendus

### Route settings

```
src/routes/settings/+page.svelte
```

Page unique avec sections :

```
┌─────────────────────────────────┐
│  ⚙️ Paramètres                  │
├─────────────────────────────────┤
│  📦 Données                     │
│    Export JSON · Import JSON    │
│    Sauvegardes disponibles      │
├─────────────────────────────────┤
│  🔌 APIs externes               │
│    RAWG API Key                 │
│    IGDB Client ID               │
│    IGDB Access Token            │
└─────────────────────────────────┘
```

### Section Données

#### Export

```svelte
<Button on:click={handleExport}>Exporter mes jeux (JSON)</Button>
```

- Appelle `TauriGameService.exportGames()`
- Ouvre le dialog de sauvegarde Tauri (`save()` depuis `@tauri-apps/plugin-dialog`)
- Toast de confirmation avec le chemin du fichier

#### Import

```svelte
<Button variant="secondary" on:click={handleImport}>Importer des jeux (JSON)</Button>
```

- Ouvre le dialog de sélection de fichier Tauri (`open()`)
- Appelle `TauriGameService.importGames(filePath)`
- **Avertissement clair** avant import : "Cette action remplace toutes vos données actuelles. Un snapshot sera créé automatiquement."
- Toast de confirmation avec le nombre de jeux importés

#### Liste des backups

```
src/presentation/components/BackupList.svelte
```

Affiche :
- Date du backup
- Nombre de jeux
- Bouton "Restaurer" (avec confirmation)
- Bouton "Supprimer"

Appelle `TauriGameService.getBackups()` au chargement.

### Section APIs externes

```
src/presentation/components/ApiConfigForm.svelte
```

Formulaire :
- **RAWG API Key** : input texte + lien vers rawg.io/apidocs
- **IGDB Client ID** : input texte + lien vers dev.twitch.tv
- **IGDB Access Token** : input password (masqué)
- Bouton "Tester la connexion" par provider (appelle une recherche test)
- Bouton "Sauvegarder"

Validation :
- Champs optionnels — une clé absente = provider désactivé
- Pas de validation de format strict (les clés varient)

### Sidebar — Mise à jour

Ajouter l'entrée "Paramètres" dans `Sidebar.svelte` :

```
🎮  Mes jeux
📊  Classement
⚙️  Paramètres     ← nouveau
```

### Indicateurs de statut provider

Dans la section API, afficher le statut de chaque provider :

```
RAWG     [✅ Configuré] ou [⚠️ Non configuré]
IGDB     [✅ Configuré] ou [⚠️ Non configuré]
HLTB     [✅ Disponible (pas de clé requise)]
```

---

## Interactions utilisateur

| Action | Comportement |
|--------|-------------|
| Clic "Exporter" | Dialog de sauvegarde → crée le fichier JSON |
| Clic "Importer" | Dialog de sélection → warning → import → toast |
| Clic "Restaurer" backup | Confirmation modale → restore → reload games |
| Sauvegarder config API | Valide → sauvegarde dans appDataDir → toast |
| Tester connexion provider | Recherche test "Elden Ring" → affiche résultat ou erreur |

---

## Composants requis

```
src/presentation/components/
├── BackupList.svelte      # Liste des backups avec actions
├── ApiConfigForm.svelte   # Formulaire clés API
├── ConfirmModal.svelte    # Modale de confirmation générique (réutilisable)
└── ProviderStatus.svelte  # Indicateur statut provider
```

> `ConfirmModal.svelte` est générique et pourra être réutilisé pour la suppression de jeux (refacto Phase 07 si besoin).

---

## Critères d'acceptation

- [ ] Export crée un fichier JSON valide sélectionnable par l'utilisateur
- [ ] Import remplace les données (avec backup automatique vérifié)
- [ ] Warning explicite affiché avant import
- [ ] Liste des backups s'affiche et la restauration fonctionne
- [ ] Config API sauvegardée et rechargée au démarrage
- [ ] Clés API non committées dans le repo
- [ ] Toast de feedback sur chaque action
- [ ] `npm run typecheck` passe

---

## Ce qui n'est PAS dans cette phase

- Gestion des erreurs de migration (évolution future)
- Interface de gestion des genres/plateformes (évolution future)
- Statistiques / dashboard (évolution future)
- Thèmes / personnalisation UI (évolution future)

---

## Après cette phase : le projet est en v1.0

À ce stade, NextGame peut remplacer l'Excel XLSM original.

Évolutions futures possibles :
- v1.1 : Recherche avancée, tags
- v1.2 : Cache images de jaquette
- v1.3 : Statistiques de la liste
- v2.0 : Virtualisation des listes si > 500 jeux
