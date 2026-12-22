# Plan de construction — NextGame

Ce dossier est **le plan du projet** et son **suivi d'avancement**. Il remplace l'ancien
`_build_plan/`. Le but : savoir à tout moment où on en est, et ne pas dériver du plan en cours
de route.

## Avancement

> Ce tableau est le **seul** endroit où figure l'état des phases. Il passe à 🚧 au démarrage
> d'une phase, est mis à jour à chaque fin de session de travail, et passe à ✅ à la fin de la
> phase, dans le même commit que son `LOG.md`.

| Phase | Sujet | État | Journal |
|---|---|---|---|
| 00 | [Bootstrap](./phase-00-bootstrap/PRD.md) | ✅ Terminée | [LOG](./phase-00-bootstrap/LOG.md) |
| 01 | [Domaine](./phase-01-domain/PRD.md) | ✅ Terminée (révisée le 2026-12-12) | [LOG](./phase-01-domain/LOG.md) |
| 02 | [Persistance](./phase-02-persistence/PRD.md) | ✅ Terminée | [LOG](./phase-02-persistence/LOG.md) |
| 03 | [Use cases](./phase-03-use-cases/PRD.md) | ✅ Terminée | [LOG](./phase-03-use-cases/LOG.md) |
| 04 | [Sauvegardes](./phase-04-backup/PRD.md) | ✅ Terminée | [LOG](./phase-04-backup/LOG.md) |
| 05 | [Métadonnées (API)](./phase-05-api-providers/PRD.md) | ✅ Terminée | [LOG](./phase-05-api-providers/LOG.md) |
| 06 | [Fondations UI](./phase-06-ui-foundation/PRD.md) | ✅ Terminée | [LOG](./phase-06-ui-foundation/LOG.md) |
| 07 | [Vues principales](./phase-07-ui-main-views/PRD.md) | ✅ Terminée | [LOG](./phase-07-ui-main-views/LOG.md) |
| 08 | [Paramètres](./phase-08-ui-settings/PRD.md) | ✅ Terminée | [LOG](./phase-08-ui-settings/LOG.md) |
| 09 | [Recette](./phase-09-recette/PRD.md) | ✅ Terminée (37 scénarios joués ; A1 à A4 corrigées ; « Got it », page des listes de valeurs, jaquette, podium ajoutés) | [LOG](./phase-09-recette/LOG.md) |
| 10 | [Bannière, jaquette et champs à compléter](./phase-10-banner-and-fields/PRD.md) | ✅ Terminée (version 0.2.0) | [LOG](./phase-10-banner-and-fields/LOG.md) |
| 11 | [Compléter les métadonnées manquantes](./phase-11-fill-missing-metadata/PRD.md) | ✅ Terminée (recette jouée sauf IGDB, Échap et « Stop », voir le LOG) | [LOG](./phase-11-fill-missing-metadata/LOG.md) |
| 12 | [Synchronisation entre machines](./phase-12-sync/PRD.md) | ⏳ À faire (PRD en brouillon, à valider : hors v1) | — |

États possibles : ⏳ À faire · 🚧 En cours · ✅ Terminée · 🔁 En révision (une phase terminée
dont le périmètre a changé ; elle repasse ✅ quand son LOG documente la révision).

## Ordre et dépendances

```
00 → 01 → 02 → 03 ─┬─ 04 ──────────┐
                   ├─ 05 ──────┐   │
                   └─ 06 ─→ 07 ┴─→ 08 ─→ 09 ─→ 10 ─→ 11 ─→ 12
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
| 09 | 08 |
| 10 | 09 |
| 11 | 10 |
| 12 | 11 |

En pratique, on avance dans l'ordre numérique : c'est un projet mené seul.

## Déroulement d'une phase

1. **Lire** : [AGENTS.md](../../AGENTS.md), [domain-model.md](../REFERENCE/domain-model.md), le
   `PRD.md` de la phase et le `LOG.md` des phases précédentes.
2. **Planifier** : proposer un plan d'implémentation et le faire valider avant de coder.
3. **Construire** sur une branche `phase/XX-nom` (voir [git.md](../REFERENCE/git.md)). Rien de
   la phase n'est commité directement sur `main`.
4. **Vérifier** chaque critère d'acceptation du PRD, un par un, en exécutant réellement les
   commandes. Un critère vérifié est **coché dans le `PRD.md`** tout de suite ; sa preuve
   (commande, résultat) va dans le `LOG.md`. Un critère non vérifié reste non coché, et le
   `LOG.md` dit pourquoi.
   Ce qui peut être vérifié par un test automatique l'est. Les essais à la main dans
   l'application (`npm run tauri dev`) sont faits par le propriétaire quand il le juge utile, et
   leur résultat va dans le `LOG.md`. Il n'y a plus de guide de recette : celui de la phase 09
   (`phase-09-recette/GUIDE.md`) a été retiré le 2026-12-22, sur décision du propriétaire, car il
   ralentissait l'avancement et créait des conflits de fusion ; il reste dans l'historique Git.
5. **Journaliser** dans `LOG.md` (modèle ci-dessous) et mettre à jour le tableau d'avancement.
6. **Fusionner** dans `main` seulement quand la [définition de terminé](#définition-de-terminé)
   est atteinte.

### Définition de terminé

Une phase est terminée, et sa branche peut être fusionnée, quand **tout** ceci est vrai :

- chaque critère d'acceptation de son `PRD.md` est coché, après vérification réelle ;
- un critère qui ne peut pas être tenu a été retiré ou modifié par une ligne de « Changements
  de périmètre » validée par le propriétaire du projet : jamais laissé non coché ;
- le `LOG.md` donne la preuve de chaque critère, les écarts et les suites ;
- le tableau d'avancement indique ✅ ;
- `npm run check` et `npm run test:coverage` passent sur la branche.

Sinon la branche n'est pas fusionnée, même si le code semble prêt.

### Fin de session de travail

Une phase tient rarement en une session. Avant de s'arrêter, même au milieu de la phase :

1. cocher dans le `PRD.md` les critères vérifiés pendant la session ;
2. compléter le `LOG.md` : critères vérifiés et preuves, ce qui reste à faire, écarts ;
3. mettre à jour l'état de la phase dans le tableau d'avancement (🚧 et ce qui reste) ;
4. commiter sur la branche de la phase.

La session suivante repart de ces trois fichiers.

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
et `cargo test` si la phase touche `src-tauri/`, et les essais faits dans `npm run tauri dev`.

## Suites
Idées et problèmes repérés, hors périmètre.
```
