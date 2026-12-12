# Plan de construction — NextGame

Ce dossier est **le plan du projet** et son **suivi d'avancement**. Il remplace l'ancien
`_build_plan/`. Le but : savoir à tout moment où on en est, et ne pas dériver du plan en cours
de route.

## Avancement

> Ce tableau est le **seul** endroit où figure l'état des phases. Il est mis à jour à la fin de
> chaque phase, dans le même commit que son `LOG.md`.

| Phase | Sujet | État | Journal |
|---|---|---|---|
| 00 | [Bootstrap](./phase-00-bootstrap/PRD.md) | ✅ Terminée | [LOG](./phase-00-bootstrap/LOG.md) |
| 01 | [Domaine](./phase-01-domain/PRD.md) | 🔁 En révision (modèle réaligné le 2026-12-12, code à mettre à jour) | [LOG](./phase-01-domain/LOG.md) |
| 02 | [Persistance](./phase-02-persistence/PRD.md) | ⏳ À faire | — |
| 03 | [Use cases](./phase-03-use-cases/PRD.md) | ⏳ À faire | — |
| 04 | [Sauvegardes](./phase-04-backup/PRD.md) | ⏳ À faire | — |
| 05 | [Métadonnées (API)](./phase-05-api-providers/PRD.md) | ⏳ À faire | — |
| 06 | [Fondations UI](./phase-06-ui-foundation/PRD.md) | ⏳ À faire | — |
| 07 | [Vues principales](./phase-07-ui-main-views/PRD.md) | ⏳ À faire | — |
| 08 | [Paramètres](./phase-08-ui-settings/PRD.md) | ⏳ À faire | — |

États possibles : ⏳ À faire · 🚧 En cours · ✅ Terminée · 🔁 En révision (une phase terminée
dont le périmètre a changé ; elle repasse ✅ quand son LOG documente la révision).

## Ordre et dépendances

```
00 → 01 → 02 → 03 ─┬─ 04 ──────────┐
                   ├─ 05 ──────┐   │
                   └─ 06 ─→ 07 ┴─→ 08
```

| Phase | Nécessite |
|---|---|
| 01 | 00 |
| 02 | 01 |
| 03 | 02 |
| 04 | 03 |
| 05 | 03 |
| 06 | 03 |
| 07 | 05, 06 |
| 08 | 04, 05, 07 |

En pratique, on avance dans l'ordre numérique : c'est un projet mené seul.

## Déroulement d'une phase

1. **Lire** : [AGENTS.md](../../AGENTS.md), [domain-model.md](../REFERENCE/domain-model.md), le
   `PRD.md` de la phase et le `LOG.md` des phases précédentes.
2. **Planifier** : proposer un plan d'implémentation et le faire valider avant de coder.
3. **Construire** sur une branche `phase/XX-nom` (voir [git.md](../REFERENCE/git.md)).
4. **Vérifier** chaque critère d'acceptation du PRD, un par un, en exécutant réellement les
   commandes. Un critère non vérifié reste non coché, avec la raison.
5. **Journaliser** dans `LOG.md` (modèle ci-dessous) et mettre à jour le tableau d'avancement.
6. **Fusionner** dans `main`.

### Règles contre la dérive

- Le `PRD.md` d'une phase est figé dès qu'elle démarre. Un changement de périmètre se fait
  uniquement dans sa section « Changements de périmètre » : date, changement, raison, validé
  par le propriétaire du projet.
- Ce qui n'est pas dans le PRD n'est pas fait. Une bonne idée hors périmètre va dans la
  section « Suites » du `LOG.md`.
- Le modèle de données ne change que dans [domain-model.md](../REFERENCE/domain-model.md),
  puis les PRD concernés y renvoient.
- Le `LOG.md` ne dit que ce qui a été vérifié. Les écarts sont écrits, pas cachés.

## Modèle de `LOG.md`

```markdown
# Phase XX — Journal

## Résumé
Ce qui a été livré, en 3 à 5 lignes.

## Critères d'acceptation
- [x] Critère 1 — vérifié par `commande` (résultat)
- [ ] Critère 2 — non vérifié : raison

## Écarts avec le PRD
Ce qui a été fait autrement que prévu, et pourquoi.

## Vérifications
Sortie réelle de `npm run check`, `npm run test:coverage`, `npm run build`,
et `npm run tauri dev` si la phase touche l'application.

## Suites
Idées et problèmes repérés, hors périmètre.
```
