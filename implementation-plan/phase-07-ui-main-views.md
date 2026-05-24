# Phase 07 — UI Main Views

## Contexte

La fondation UI est posée (Phase 06 mergée), le design system et les stores sont en place.
Cette phase implémente les vues principales : listes avec drag & drop, classement final, filtres, et formulaire jeu.

**Branche :** `phase/07-ui-main-views`
**Dépend de :** Phase 06 mergée sur `main`
**Recommandé :** Phases 04 et 05 mergées aussi (pour Export/Sync)

---

## Objectif

L'utilisateur peut ajouter, modifier, supprimer, réordonner ses jeux par drag & drop, voir le classement final et filtrer ses listes.

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/ranking-rules.md`
- `docs/domain-model.md`

---

## Règles absolues

- Aucune règle métier dans les composants
- Les composants appellent les stores, les stores appellent `TauriGameService`
- Drag & drop : **simple et robuste avant tout**. Pas d'animation complexe en v1.

---

## Livrables attendus

### Vue principale — `/games`

```
src/routes/games/+page.svelte
```

Layout deux colonnes :
```
┌─────────────────────┬───────────────────────┐
│   Jeux possédés     │   Jeux non possédés   │
│   (drag & drop)     │   (drag & drop)       │
│                     │                       │
│  [+ Ajouter]        │  [+ Ajouter]          │
└─────────────────────┴───────────────────────┘
```

### Composant `GameList.svelte`

```
src/presentation/components/GameList.svelte
```

Props :
```ts
export let games: Game[]
export let owned: boolean
export let onReorder: (orderedIds: string[]) => void
export let onDelete: (id: string) => void
export let onEdit: (game: Game) => void
export let onSyncMetadata: (game: Game) => void
```

Fonctionnalité drag & drop avec **SortableJS** :

```ts
import Sortable from 'sortablejs'
import { onMount, onDestroy } from 'svelte'

onMount(() => {
  const sortable = Sortable.create(listElement, {
    animation: 150,
    handle: '.drag-handle',
    onEnd: (event) => {
      // Recalculer l'ordre et appeler onReorder
    },
  })
  return () => sortable.destroy()
})
```

> ⚠️ Ne pas essayer de synchroniser les deux listes entre elles. Chaque liste est indépendante.

### Composant `GameCard.svelte`

```
src/presentation/components/GameCard.svelte
```

Affiche :
- Poignée de drag (icône ≡)
- Titre du jeu
- Badge plateforme
- Badges genres (max 2 affichés)
- Metascore (coloré selon valeur : vert ≥ 75, jaune 50–74, rouge < 50)
- Durée HLTB (main story)
- Rang manuel actuel
- Actions : Éditer · Sync · Supprimer

### Composant `GameForm.svelte` (modal)

```
src/presentation/components/GameForm.svelte
```

Formulaire ajout / édition :
- Titre (obligatoire)
- Plateforme
- Genres (multi-select ou tags input simple)
- Possédé (toggle)
- Metascore (optionnel)
- HLTB main / completionist (optionnel, en heures pour l'affichage)
- Notes (textarea)

Validation côté UI avec Zod avant envoi.

### Barre de filtres

```
src/presentation/components/FilterBar.svelte
```

Filtres disponibles :
- **Recherche texte** : filtre par titre (debounce 300ms)
- **Plateforme** : dropdown multi-select (valeurs extraites des jeux existants)
- **Genre** : checkboxes (valeurs extraites des jeux existants)
- **Statut** : Tous / Possédés / Non possédés

Les filtres sont gérés dans `ui.store.ts` et appliqués via `FilterGamesUseCase`.

### Vue classement final — `/ranking`

```
src/routes/ranking/+page.svelte
```

Affiche :
- Tableau du classement calculé (position, titre, score, owned, metascore, durée)
- **Dropdown** mode de tri :
  - Classement final (défaut)
  - Classement manuel
  - Metascore
  - Durée (main)
  - Durée (completionist)
- Bouton **"Recalculer"** (appelle `CalculateRankingUseCase`)

Composant `RankingTable.svelte` :

```
src/presentation/components/RankingTable.svelte
```

```ts
export let rankedGames: RankedGame[]
export let sortMode: SortMode
export let sortDirection: SortDirection
```

Colonnes :
| # | Titre | Score | Owned | Metascore | HLTB Main | Actions |
|---|-------|-------|-------|-----------|-----------|---------|

---

## Interactions utilisateur à implémenter

| Action | Déclencheur | Comportement |
|--------|-------------|--------------|
| Ajouter un jeu | Bouton "+ Ajouter" | Ouvre `GameForm` en mode création |
| Éditer un jeu | Bouton Éditer sur GameCard | Ouvre `GameForm` prérempli |
| Supprimer un jeu | Bouton Supprimer + confirmation | Appelle `deleteGame`, renumérotion |
| Réordonner | Drag & drop dans GameList | Appelle `reorderGames` |
| Filtrer | FilterBar | Applique filtres sur les listes |
| Sync métadonnées | Bouton Sync sur GameCard | Appelle `syncMetadata`, toast résultat |
| Voir classement | Nav → /ranking | Charge et affiche `calculateRanking` |
| Changer tri classement | Dropdown mode | Retri côté client sans recalcul |

---

## Critères d'acceptation

- [ ] Ajout d'un jeu fonctionne et apparaît dans la liste
- [ ] Suppression retire le jeu et renuméroté correctement
- [ ] Drag & drop réordonne et persiste le nouvel ordre
- [ ] Filtres réduisent les listes affichées (sans modifier les données)
- [ ] Vue classement affiche tous les jeux dans le bon ordre
- [ ] Dropdown tri change l'affichage du classement
- [ ] Formulaire valide les champs requis avant soumission
- [ ] `npm run typecheck` passe

---

## Ce qui n'est PAS dans cette phase

- Page settings / clés API (Phase 08)
- Export / Import depuis l'UI (Phase 08)
- Liste des backups (Phase 08)
- Animations complexes
- Virtualisation des listes (évolution future si besoin)
