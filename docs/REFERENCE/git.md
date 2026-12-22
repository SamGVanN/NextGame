# Conventions Git — NextGame

## Branches

En kebab-case, en minuscules.

| Type | Format | Exemple |
|---|---|---|
| Plan | `plan/XX-nom` (les plans 00 à 11 ont utilisé `phase/XX-nom`) | `plan/12-sync` |
| Fonctionnalité sans plan | `feature/description` | `feature/rating-stars` |
| Correction | `fix/description` | `fix/ranking-tie-breaker` |
| Documentation | `docs/description` | `docs/realign-specs` |
| Maintenance | `chore/description` | `chore/upgrade-vitest` |

`main` est toujours dans un état qui passe `npm run check`.

## Messages de commit

```
<type>(<scope>): <résumé à l'impératif, en anglais>

[corps : le pourquoi, pas le quoi]
```

| Type | Usage |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `refactor` | Restructuration sans changement de comportement |
| `test` | Tests seuls |
| `docs` | Documentation seule |
| `build` | Outillage, dépendances, configuration de build |
| `chore` | Maintenance diverse |

| Scope | Usage |
|---|---|
| `domain`, `application`, `infrastructure`, `presentation` | Couche concernée |
| `tauri` | Partie Rust, `src-tauri/` |
| `deps` | Dépendances |
| (aucun) | Transverse |

Exemples : `feat(domain): add PlayStatus value object`,
`fix(infrastructure): wrap saveAll in a transaction`.

## Intégration

- Une branche par plan, `plan/XX-nom` : rien d'un plan n'est commité directement sur `main`.
  La branche n'est fusionnée qu'une fois la
  [définition de terminé](../PLANS/README.md#définition-de-terminé) atteinte :
  1. tous les critères d'acceptation du `PLAN.md` sont cochés après vérification ;
  2. les exigences livrées sont à ✅ dans [PRODUCT.md](../PRODUCT.md), et décrites pour
     l'utilisateur dans [CHANGELOG.md](../../CHANGELOG.md) ;
  3. `npm run check` passe ;
  4. `npm run test:coverage` passe ;
  5. le `LOG.md` du plan est écrit et le tableau d'avancement indique ✅.
- Une branche `feature/…` ou `fix/…` met à jour [PRODUCT.md](../PRODUCT.md) quand elle change
  le comportement du produit.
- Toute branche dont le changement est visible par l'utilisateur, plan compris, ajoute son
  entrée sous « Non publié » dans [CHANGELOG.md](../../CHANGELOG.md) (skill
  [update-changelog](../../.claude/skills/update-changelog/SKILL.md)).
- Une version se prépare sur une branche `chore/release-<version>` (skill
  [prepare-release](../../.claude/skills/prepare-release/SKILL.md)) ; le tag `v<version>` est
  posé sur `main` par le propriétaire, ou avec son accord.
- Fusion par pull request ou en local avec `git merge --no-ff`, pour garder le plan lisible
  dans l'historique.
- Les branches fusionnées sont supprimées.

## Fins de ligne

Sous Windows : `git config core.autocrlf true`. Ailleurs : `input`.

## Hook pre-commit (facultatif)

`.git/hooks/pre-commit` :

```sh
#!/bin/sh
set -e
npm run check
```

`set -e` arrête le commit dès la première commande qui échoue.
