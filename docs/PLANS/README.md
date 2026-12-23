# Plans — NextGame

Ce dossier dit **comment** un changement du produit se construit, et suit son avancement. Ce que
le produit fait et doit faire est dans [PRODUCT.md](../PRODUCT.md) : un plan livre une ou
plusieurs de ses exigences, et ne les recopie pas.

Les plans 00 à 11 s'appelaient des « phases » : ils ont construit la V1 et sont terminés. Leurs
`PLAN.md` (anciens `PRD.md`) et `LOG.md` sont gardés tels quels, comme historique des décisions.

## Quand faut-il un plan ?

- **Un plan** quand le changement demande une conception à faire valider avant de coder : modèle
  de données, format de fichier, plusieurs couches touchées, règle délicate (la synchronisation,
  par exemple).
- **Pas de plan** pour un changement plus petit (une issue, un réglage d'interface, une
  correction) : une branche `feature/…` ou `fix/…` suffit. Elle met à jour
  [PRODUCT.md](../PRODUCT.md) si le comportement du produit change.

Dans les deux cas, une exigence nouvelle ou modifiée de `PRODUCT.md` est validée par le
propriétaire du projet.

## Avancement

> Ce tableau est le **seul** endroit où figure l'état des plans. Il passe à 🚧 au démarrage
> d'un plan, est mis à jour à chaque fin de session de travail, et passe à ✅ à la fin du plan,
> dans le même commit que son `LOG.md`.

| Plan | Sujet | Exigences | État | Journal |
|---|---|---|---|---|
| 00 | [Bootstrap](./00-bootstrap/PLAN.md) | — | ✅ Terminé | [LOG](./00-bootstrap/LOG.md) |
| 01 | [Domaine](./01-domain/PLAN.md) | CLS-01, LST-03 | ✅ Terminé (révisé le 2026-12-12) | [LOG](./01-domain/LOG.md) |
| 02 | [Persistance](./02-persistence/PLAN.md) | VAL-01, DON-07 | ✅ Terminé | [LOG](./02-persistence/LOG.md) |
| 03 | [Use cases](./03-use-cases/PLAN.md) | LST, VAL | ✅ Terminé | [LOG](./03-use-cases/LOG.md) |
| 04 | [Sauvegardes](./04-backup/PLAN.md) | DON | ✅ Terminé | [LOG](./04-backup/LOG.md) |
| 05 | [Métadonnées (API)](./05-api-providers/PLAN.md) | MET-01 à MET-04 | ✅ Terminé | [LOG](./05-api-providers/LOG.md) |
| 06 | [Fondations UI](./06-ui-foundation/PLAN.md) | APP | ✅ Terminé | [LOG](./06-ui-foundation/LOG.md) |
| 07 | [Vues principales](./07-ui-main-views/PLAN.md) | LST, JEU, CLS, FLT | ✅ Terminé | [LOG](./07-ui-main-views/LOG.md) |
| 08 | [Paramètres](./08-ui-settings/PLAN.md) | MET-08, DON, VAL | ✅ Terminé | [LOG](./08-ui-settings/LOG.md) |
| 09 | [Recette](./09-recette/PLAN.md) | LST-04, CLS-03 | ✅ Terminé (37 scénarios joués ; A1 à A4 corrigées ; « Got it », page des listes de valeurs, jaquette, podium ajoutés) | [LOG](./09-recette/LOG.md) |
| 10 | [Bannière, jaquette et champs à compléter](./10-banner-and-fields/PLAN.md) | JEU-04, JEU-05, LST-05 | ✅ Terminé (version 0.2.0) | [LOG](./10-banner-and-fields/LOG.md) |
| 11 | [Compléter les métadonnées manquantes](./11-fill-missing-metadata/PLAN.md) | MET-05 à MET-07 | ✅ Terminé (recette jouée sauf IGDB, Échap et « Stop », voir le LOG) | [LOG](./11-fill-missing-metadata/LOG.md) |
| 12 | [Synchronisation entre machines](./12-sync/PLAN.md) | SYN | ⏳ À faire (validé le 2026-12-22) | — |
| 13 | [Mises à jour depuis GitHub](./13-updates/PLAN.md) | APP-08 à APP-10 | ✅ Terminé (mené avant le plan 12 ; mise à jour 0.2.1 → 0.3.0 depuis GitHub vérifiée sous Windows et Linux) | [LOG](./13-updates/LOG.md) |
| 14 | [Cadrage de la bannière](./14-banner-framing/PLAN.md) | JEU-10 | ⏳ À faire (validé le 2026-12-23, développement plus tard) | — |

États possibles : ⏳ À faire · 🚧 En cours · ✅ Terminé · 🔁 En révision (un plan terminé dont
le périmètre a changé ; il repasse ✅ quand son LOG documente la révision).

Les colonnes « Exigences » des plans 00 à 11 sont posées après coup, pour retrouver d'où vient
une exigence ; elles indiquent les principales, pas toutes.

Un plan à venir prend le numéro suivant ; on avance dans l'ordre, c'est un projet mené seul.

## Déroulement d'un plan

1. **Écrire** le `PLAN.md` (modèle ci-dessous) : les exigences de `PRODUCT.md` qu'il livre, la
   conception, les critères d'acceptation. Les exigences manquantes s'ajoutent d'abord à
   `PRODUCT.md`, en ⏳. Le plan est validé par le propriétaire avant de coder.
2. **Lire** : [AGENTS.md](../../AGENTS.md), [PRODUCT.md](../PRODUCT.md),
   [domain-model.md](../REFERENCE/domain-model.md), le `PLAN.md` et le `LOG.md` des plans
   précédents.
3. **Planifier** l'implémentation et la faire valider avant de coder.
4. **Construire** sur une branche `plan/XX-nom` (voir [git.md](../REFERENCE/git.md)). Rien du
   plan n'est commité directement sur `main`.
5. **Vérifier** chaque critère d'acceptation, un par un, en exécutant réellement les commandes.
   Un critère vérifié est **coché dans le `PLAN.md`** tout de suite ; sa preuve (commande,
   résultat) va dans le `LOG.md`. Un critère non vérifié reste non coché, et le `LOG.md` dit
   pourquoi.
   Ce qui peut être vérifié par un test automatique l'est. Les essais à la main dans
   l'application (`npm run tauri dev`) sont faits par le propriétaire quand il le juge utile, et
   leur résultat va dans le `LOG.md`. Il n'y a plus de guide de recette : celui de la phase 09
   (`09-recette/GUIDE.md`) a été retiré le 2026-12-22, sur décision du propriétaire, car il
   ralentissait l'avancement et créait des conflits de fusion ; il reste dans l'historique Git.
6. **Mettre à jour `PRODUCT.md`** : les exigences livrées passent à ✅ ; et `CHANGELOG.md` :
   ce que l'utilisateur voit de nouveau, sous « Non publié ».
7. **Journaliser** dans `LOG.md` (modèle ci-dessous) et mettre à jour le tableau d'avancement.
8. **Fusionner** dans `main` seulement quand la [définition de terminé](#définition-de-terminé)
   est atteinte, et avec l'accord du propriétaire.

### Définition de terminé

Un plan est terminé, et sa branche peut être fusionnée, quand **tout** ceci est vrai :

- chaque critère d'acceptation de son `PLAN.md` est coché, après vérification réelle ;
- un critère qui ne peut pas être tenu a été retiré ou modifié par une ligne de « Changements
  de périmètre » validée par le propriétaire du projet : jamais laissé non coché ;
- les exigences qu'il livre sont à ✅ dans [PRODUCT.md](../PRODUCT.md) ;
- ce qu'il change pour l'utilisateur est sous « Non publié » dans
  [CHANGELOG.md](../../CHANGELOG.md) ;
- le `LOG.md` donne la preuve de chaque critère, les écarts et les suites ;
- le tableau d'avancement indique ✅ ;
- `npm run check` et `npm run test:coverage` passent sur la branche.

Sinon la branche n'est pas fusionnée, même si le code semble prêt.

### Fin de session de travail

Un plan tient rarement en une session. Avant de s'arrêter, même au milieu du plan :

1. cocher dans le `PLAN.md` les critères vérifiés pendant la session ;
2. compléter le `LOG.md` : critères vérifiés et preuves, ce qui reste à faire, écarts ;
3. mettre à jour l'état du plan dans le tableau d'avancement (🚧 et ce qui reste) ;
4. commiter sur la branche du plan.

La session suivante repart de ces trois fichiers.

### Règles contre la dérive

- Le `PLAN.md` est figé dès que le plan démarre. Un changement de périmètre se fait uniquement
  dans sa section « Changements de périmètre » : date, changement, raison, validé par le
  propriétaire du projet.
- Ce qui n'est ni dans `PRODUCT.md` ni dans le plan n'est pas fait. Une bonne idée hors
  périmètre va dans la section « Suites » du `LOG.md`, puis dans les
  [Idées à trier](../PRODUCT.md#idées-à-trier) de `PRODUCT.md`.
- Le modèle de données ne change que dans [domain-model.md](../REFERENCE/domain-model.md),
  puis les plans concernés y renvoient.
- Ce qui décrit durablement le fonctionnement du produit (format de fichier, règle de fusion…)
  va dans [REFERENCE/](../REFERENCE/) ou [DEVELOPMENT/](../DEVELOPMENT/) à la fin du plan : un
  plan terminé est un historique, pas une référence.
- Le `LOG.md` ne dit que ce qui a été vérifié. Les écarts sont écrits, pas cachés.

## Modèle de `PLAN.md`

```markdown
# Plan XX — Sujet

## Objectif
Le problème résolu, en quelques lignes. Origine (issue, discussion, LOG).

## Exigences livrées
Les ID de PRODUCT.md (XXX-01…), et rien d'autre.

## Dépendances
Plans ou changements nécessaires avant.

## Conception
Comment c'est construit : modèle, règles, couches touchées, documentation à mettre à jour.

## Hors périmètre

## Critères d'acceptation
- [ ] Critère vérifiable, avec la façon de le vérifier (test, commande, essai).

## Risques

## Changements de périmètre
| Date | Changement | Raison |
|---|---|---|
```

## Modèle de `LOG.md`

```markdown
# Plan XX — Journal

## Résumé
Ce qui a été livré, en 3 à 5 lignes.

## Critères d'acceptation
- [x] Critère 1 — vérifié par `commande` (résultat)
- [ ] Critère 2 — non vérifié : raison

## Écarts avec le plan
Ce qui a été fait autrement que prévu, et pourquoi.

## Vérifications
Sortie réelle de `npm run check`, `npm run test:coverage`, `npm run build`,
et `cargo test` si le plan touche `src-tauri/`, et les essais faits dans `npm run tauri dev`.

## Suites
Idées et problèmes repérés, hors périmètre.
```
