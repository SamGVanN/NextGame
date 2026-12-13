# Conventions de code — NextGame

Le code existant suit ces règles ; en cas de doute, s'aligner sur lui.

## TypeScript

- `strict: true` (dans `tsconfig.json`). Ne jamais le désactiver.
- Pas de `any`. Préférer `unknown` puis un type guard.
- `as` interdit, avec deux exceptions :
  - dans la fonction `createXxx()` d'un value object brandé, après validation ;
  - dans les tests, pour simuler une donnée invalide qui contourne les factories.
- Imports de types avec `import type` (ou `import { type X }`) : `verbatimModuleSyntax` est actif.
- Fonctions et interfaces plutôt que classes. Seules exceptions : les erreurs (`extends Error`)
  et les adaptateurs d'infrastructure qui implémentent un port, si c'est plus lisible.
- Énumérations : un tableau `as const`, dont le type est dérivé, plus un type guard `isXxx()`.
  Pas de `enum` TypeScript.

## Validation

| Où | Comment |
|---|---|
| `domain/` | Fonctions `createXxx()` écrites à la main. **Pas de Zod.** |
| `application/` | Zod pour les entrées venant de l'interface (DTO). |
| `infrastructure/` | Zod pour tout ce qui vient de l'extérieur : réponses d'API, fichiers de backup, lignes SQL si besoin. |

## Nommage

| Élément | Convention | Exemple |
|---|---|---|
| Fichier qui exporte une entité, un VO, un port, une erreur, un adaptateur | PascalCase | `Game.ts`, `ManualRank.ts`, `SqliteGameRepository.ts` |
| Fichier de service ou de use case | camelCase + suffixe | `ranking.service.ts`, `addGame.useCase.ts` |
| Composant Svelte | PascalCase | `GameCard.svelte` |
| Test | `*.spec.ts` dans `src/tests/`, même arborescence que `src/` | `src/tests/domain/ranking.spec.ts` |
| Types, interfaces | PascalCase | `RankedGame` |
| Fonctions, variables | camelCase | `rankGames` |
| Constantes | UPPER_SNAKE_CASE | `MIN_MANUAL_RANK` |
| Codes stockés (statuts, modes) | snake_case anglais | `early_access` |
| Libellés affichés | anglais en V1, dans le dictionnaire `src/presentation/i18n/` (français après la V1) | « Early Access » |
| Messages de log et d'erreur | anglais, toujours | `RAWG answered HTTP 500` |

## Textes de l'interface

Aucun texte affiché n'est écrit en dur dans un composant : il vient du dictionnaire
`src/presentation/i18n/`. La V1 n'a que l'anglais ; ajouter le français consistera à écrire un
second dictionnaire du même type, sans toucher aux composants. Les logs ne passent pas par le
dictionnaire : ils restent en anglais.

## Imports

- Imports explicites et relatifs dans `src/domain`, `src/application`, `src/infrastructure`.
- Pas de fichier « barrel » (`index.ts` qui réexporte) ni de `export *`.

## Erreurs

- Le domaine lève des `DomainError` (`ValidationError`, `NotFoundError`).
- « Introuvable » se signale par `null` dans les repositories ; le use case décide s'il lève
  une `NotFoundError`.
- Une erreur n'est jamais avalée en silence : soit elle est montrée à l'utilisateur avec un
  message qui dit quoi faire, soit elle remonte.
- Dans l'interface, `notifications.attempt` montre l'erreur et la journalise en `error`. Une
  action qui porte sur un fichier ou un nom choisi par l'utilisateur (import, restauration,
  fichier de paramètres, nom d'une valeur de liste) passe un texte de refus : sa
  `ValidationError` est alors prévue, affichée avec ce texte, et journalisée en `info`. Une
  `ProviderError` n'est pas journalisée une seconde fois.

## Mise en forme

2 espaces, apostrophes simples, points-virgules, lignes de 100 à 120 caractères maximum.
Les fichiers de config générés par les outils (Svelte, Vite) gardent leur style d'origine.

## Commentaires

- Un en-tête JSDoc par fichier et par fonction exportée.
- Les commentaires expliquent le **pourquoi**, pas le quoi.
