# Stratégie de tests — NextGame

## Principes

- Les tests vivent dans `src/tests/`, avec la même arborescence que `src/`
  (`src/tests/domain/ranking.spec.ts` teste `src/domain/services/ranking.service.ts`).
- Fichiers `*.spec.ts`, exécutés par Vitest (`npm run test`).
- Aucun test n'appelle le réseau ni le vrai disque de l'utilisateur.
- Un bug corrigé reçoit un test qui l'aurait détecté.

## Par couche

| Couche | Comment tester | Doublures |
|---|---|---|
| `domain/` | Appels directs des fonctions | Aucune |
| `application/` | Use case branché sur des **implémentations en mémoire** des ports (`InMemoryGameRepository`…) écrites dans `src/tests/fakes/` | Fakes typés par le port, pas de `vi.fn()` déguisé en port |
| `infrastructure/` (SQL) | Vrai SQLite en mémoire : `better-sqlite3` derrière le driver Drizzle `sqlite-proxy`, donc le même code que dans l'app | Aucune |
| `infrastructure/` (API) | Réponses JSON enregistrées dans `src/tests/fixtures/` (script `scripts/record-api-fixtures.mjs`, voir [api-providers.md](./api-providers.md#fixtures-des-tests)), servies par un faux client HTTP (`FakeHttp`) | Faux client HTTP |
| `presentation/` | Stores et composants dans un DOM simulé, avec `@testing-library/svelte` (voir plus bas) | Les vrais use cases branchés sur les fakes en mémoire (`failNext()` pour simuler une erreur) |

## Tests de l'interface

Choix de la phase 06 :

- **`@testing-library/svelte`** rend un composant Svelte 5 et l'interroge comme un utilisateur
  (par rôle, par texte). Son plugin `svelteTesting()` fait charger la version navigateur de
  Svelte et nettoie le DOM après chaque test.
- **`happy-dom`** simule le DOM. Préféré à `jsdom` : il gère `<dialog>.showModal()` et
  n'impose pas de Node plus récent (`jsdom` 31 exige Node 22.22.2, le projet accepte 22.12).
- Écarté : le mode navigateur de Vitest (Playwright), qui demande un vrai navigateur, plus
  lourd pour un projet personnel.

`vitest.config.ts` définit deux projets :

| Projet | Fichiers | Environnement |
|---|---|---|
| `core` | tous les `*.spec.ts` hors `src/tests/presentation/` | Node |
| `presentation` | `src/tests/presentation/**/*.spec.ts` | `happy-dom`, avec les plugins SvelteKit (alias, runes) et `svelteTesting()` |

Un composant qui n'existe que pour un test s'appelle `*.test.svelte` et vit à côté de son
test.

Les pages (phase 07) se testent entières, dans `src/tests/presentation/pages/` :
`renderPages()` (`pageTest.ts`) les affiche dans le vrai `AppShell`, sur les vrais use cases
branchés sur les fakes, et attend la première lecture. `restartOn()` rouvre l'application sur
le même stockage, comme un redémarrage. Le DOM simulé ne joue pas un vrai glisser de
SortableJS : `dragInList()` rejoue ce que fait la bibliothèque (début, élément déplacé, fin).
Le geste réel est vérifié dans la recette de la phase 09.

`npm run typecheck` lance `svelte-check`, qui vérifie aussi les types des fichiers `.svelte`.

## Couverture

`npm run test:coverage` mesure la couverture de `src/domain/`, `src/application/`,
`src/infrastructure/` et des fichiers `.ts` de `src/presentation/` (stores, traduction des
erreurs). Les composants `.svelte` n'y entrent pas : leurs tests vérifient le comportement.

- `ranking.service.ts` et `rankOrder.service.ts` : **100 %** obligatoire, imposé par un seuil
  dans `vitest.config.ts`.
- Le reste du domaine : viser 100 %, chaque invariant de value object testé (valeurs limites,
  `NaN`, `Infinity`, décimales).
- Quand une couche gagne du code, l'ajouter à `coverage.include` dans `vitest.config.ts`.

## Fabriquer des données de test

Passer par les factories du domaine (`createGame`, `createManualRank`…), jamais par des objets
littéraux typés à la main : les tests vérifient alors aussi les invariants.

```typescript
function makeGame(overrides: Partial<Parameters<typeof createGame>[0]> = {}): Game {
  return createGame({
    id: crypto.randomUUID(),
    title: 'Test Game',
    owned: true,
    manualRank: createManualRank(1),
    // ...autres champs obligatoires, voir domain-model.md
    ...overrides,
  });
}
```

Pour simuler une donnée corrompue qui contourne les factories (lue en base ou dans un
backup), un `as` est accepté dans les tests uniquement.

## Windows

Vitest plante si le terminal est ouvert sur une lettre de lecteur en minuscule (`d:\`) :
voir [development.md](./development.md#vérifications).
