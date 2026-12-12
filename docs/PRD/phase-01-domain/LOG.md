# Phase 01 — Journal

## Livraison initiale (2026-10-09, commit `7d31414`)

Entité `Game`, value objects, `rankGames()`, ports, erreurs du domaine, 14 tests de classement.
La phase avait été codée d'après `_build_plan/prd.md` et non d'après le PRD de `docs/` : on
obtenait un hybride, avec des value objects (`Source`, `GameStatus`, `GameMode`, `Duration`)
que `Game` n'utilisait pas.

## Audit du 2026-12-12

L'ancien journal annonçait « invariants validés » et « 100 % de couverture ». En réalité :

- `metascore: 0` devenait `null` (`||` au lieu de `??`) ;
- `ManualRank`, `Metascore` et les durées acceptaient `NaN`, `Infinity` et les décimales ; un
  seul rang `NaN` cassait tout le classement ;
- `'Other'` faisait partie des types `Platform`, `Genre`, `Source` mais était refusé par leurs
  factories ;
- la couverture n'était pas mesurable (aucun outil installé).

Corrigé et testé (86 tests, 100 % sur `ranking.service.ts`), fusion `032b068`.

## Révision en cours

Le modèle a été réaligné sur le classeur Excel le 2026-12-12 (voir le PRD). Le code doit
maintenant être mis à jour pour correspondre au PRD révisé. Cette section sera complétée,
avec le modèle de journal de [docs/PRD/README.md](../README.md), à la fin de la révision.
