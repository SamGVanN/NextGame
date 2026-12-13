# PRD — Phase 09 : Recette

## Objectif

Vérifier à la main, sur l'application finale installée, tout ce que les tests automatiques ne
peuvent pas prouver : fenêtres et boîtes de dialogue natives, permissions des plugins, appels
réseau réels, comportement après redémarrage. Les phases 04 à 08 ne font pas d'essai manuel :
elles reportent leurs vérifications ici (décision du propriétaire, 2026-12-12).

## Dépendances

Phase 08.

## Périmètre

- Le guide de recette, [GUIDE.md](./GUIDE.md) : un scénario par vérification, avec ses étapes
  et le résultat attendu. Chaque phase 04 à 08 y ajoute ses vérifications manuelles, dans sa
  section, au moment où elle les reporte.
- Construction de l'installateur (`npm run tauri build`) et installation sur la machine du
  propriétaire.
- Déroulement du guide par le propriétaire du projet, sur l'application installée (et dans
  `npm run tauri dev` pour les scénarios qui demandent une version modifiée, signalés dans le
  guide).
- Correction des anomalies trouvées, avec un test automatique qui les reproduit quand c'est
  possible, sur la branche de la phase.

## Hors périmètre

Nouvelles fonctionnalités. Une amélioration souhaitée pendant la recette va dans les Suites du
`LOG.md`.

## Critères d'acceptation

- [x] L'installateur se construit et l'application installée démarre sur une machine sans
  outil de développement lancé.
- [ ] Chaque scénario du guide a été joué ; son résultat (conforme ou anomalie) est dans le
  `LOG.md`.
- [ ] Chaque anomalie est corrigée et son scénario rejoué, ou reportée dans les Suites avec
  l'accord du propriétaire.
- [ ] Les données réelles du propriétaire n'ont jamais été modifiées par un scénario qui ne le
  prévoyait pas (scénarios destructifs joués sur une copie, voir le guide).
- [ ] `npm run check`, `npm run test:coverage` et `cargo test` passent.

## Changements de périmètre

Aucun.
