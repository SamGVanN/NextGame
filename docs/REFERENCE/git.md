# Conventions Git — NextGame

## Branches

En kebab-case, en minuscules.

| Type | Format | Exemple |
|---|---|---|
| Phase | `phase/XX-nom` | `phase/02-persistence` |
| Fonctionnalité hors phase | `feature/description` | `feature/rating-stars` |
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

- Une branche par phase, `phase/XX-nom` : rien d'une phase n'est commité directement sur
  `main`. La branche n'est fusionnée qu'une fois la
  [définition de terminé](../PRD/README.md#définition-de-terminé) atteinte :
  1. tous les critères d'acceptation du `PRD.md` sont cochés après vérification ;
  2. `npm run check` passe ;
  3. `npm run test:coverage` passe ;
  4. le `LOG.md` de la phase est écrit et le tableau d'avancement indique ✅.
- Fusion par pull request ou en local avec `git merge --no-ff`, pour garder la phase lisible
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
