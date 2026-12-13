# PRD — Phase 06 : Fondations UI

## Objectif

Le squelette de l'interface branché sur les use cases : navigation, état partagé, composants de
base, gestion des erreurs visible.

## Dépendances

Phase 03.

## Périmètre

### Assemblage

- `src/routes/+layout.ts` : `export const ssr = false`.
- `src/composition-root.ts` : instancie l'infrastructure (connexion, repositories, paramètres,
  fournisseurs, stockage des sauvegardes) et appelle `createUseCases`. C'est le seul fichier de
  l'interface qui importe `infrastructure/`.
- Alias `$presentation` vers `src/presentation` dans `svelte.config.js`.

### État partagé (`src/presentation/stores/`)

Modules Svelte 5 (`*.svelte.ts`, runes) : jeux, listes paramétrables, filtres, notifications.
Ils appellent les use cases et ne contiennent aucune règle métier.

### Interface

- Layout avec navigation : **Listes**, **Classement**, **Paramètres** (pages vides pour l'instant).
- Composants de base (`src/presentation/components/`) : `Button`, `Badge`, `Modal`, `Select`,
  `MultiSelect`, `Toast`, `ErrorMessage`.
- Thème Tailwind v4 défini dans `src/app.css` (bloc `@theme`).
- Toute erreur d'un use case s'affiche à l'utilisateur avec un message qui dit quoi faire.

### Tests

Choisir et installer l'outillage de test des composants (par exemple
`@testing-library/svelte`), documenter le choix dans
[testing.md](../../DEVELOPMENT/testing.md).

## Hors périmètre

Listes, classement et formulaires (07), paramètres (08), thème sombre.

## Critères d'acceptation

- [ ] Un scénario « ouverture de l'application et navigation entre les trois pages » est
  ajouté à la section Phase 06 du [guide de recette](../phase-09-recette/GUIDE.md).
- [ ] Aucun fichier de `src/presentation/` ou `src/routes/` n'importe `infrastructure/`
  (sauf `composition-root.ts`).
- [ ] Une erreur simulée dans un use case s'affiche dans un toast.
- [ ] Les composants de base ont un test chacun.
- [ ] Aucune syntaxe Svelte 4 (`export let`, `$:`, `on:`, `<slot />`).
- [ ] `npm run check` et `npm run build` passent.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Critère « `npm run tauri dev` ouvre l'application et la navigation fonctionne » remplacé par un scénario ajouté au guide de recette de la phase 09 | Le propriétaire fait le moins d'essais manuels possible avant la fin de la phase 08 : ils sont regroupés dans la recette de la phase 09, sur l'application finale. Validé par le propriétaire du projet |
| 2026-12-13 | Interface en anglais pour la V1 : navigation **Lists**, **Ranking**, **Settings**, messages d'erreur et libellés en anglais. Tous les textes de l'interface passent par un dictionnaire (`src/presentation/i18n/`), prêt à recevoir le français. Les logs sont toujours en anglais. Les erreurs des use cases restent en anglais ; la présentation y ajoute ce qu'il faut faire | La traduction est prévue après la V1 : l'architecture la prépare sans la faire. Validé par le propriétaire du projet |
