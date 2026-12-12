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
| `presentation/` | Tests de composants ciblés sur la logique d'affichage (outillage choisi en phase 06) | Use cases simulés |

## Couverture

`npm run test:coverage` mesure la couverture de `src/domain/`, `src/application/` et `src/infrastructure/`.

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
