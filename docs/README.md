# Documentation — NextGame

## Organisation

```
docs/
├── PRODUCT.md     Ce que le produit fait et doit faire (le PRD)
├── REFERENCE/     Comment il le fait : ce qui fait foi pour tout le projet
├── DEVELOPMENT/   Comment travailler
└── PLANS/         Comment un changement se construit, et son avancement
```

## PRODUCT.md — les exigences

[PRODUCT.md](./PRODUCT.md) : pourquoi NextGame existe, ses principes, et **toutes** ses
fonctionnalités, livrées (✅) ou prévues (⏳), sans dire comment elles sont construites. C'est
la seule liste des fonctionnalités : tout changement de comportement la met à jour.

## REFERENCE — ce qui fait foi

| Document | Contenu |
|---|---|
| [domain-model.md](./REFERENCE/domain-model.md) | **Le modèle de données, seule source.** Entités, règles, listes, ports |
| [ranking-rules.md](./REFERENCE/ranking-rules.md) | L'algorithme de classement |
| [architecture.md](./REFERENCE/architecture.md) | Couches, exécution dans Tauri, plugins, SvelteKit |
| [coding-standards.md](./REFERENCE/coding-standards.md) | Conventions de code |
| [git.md](./REFERENCE/git.md) | Branches, commits, intégration |

## DEVELOPMENT — comment travailler

| Document | Contenu |
|---|---|
| [development.md](./DEVELOPMENT/development.md) | Installation, commandes, build, dépannage |
| [testing.md](./DEVELOPMENT/testing.md) | Stratégie de tests par couche, couverture |
| [data-safety.md](./DEVELOPMENT/data-safety.md) | Emplacement des données, format et règles de sauvegarde |
| [api-providers.md](./DEVELOPMENT/api-providers.md) | RAWG, IGDB (HowLongToBeat écarté) |

## PLANS — construire un changement

[PLANS/README.md](./PLANS/README.md) : quand un changement a besoin d'un plan, tableau
d'avancement, déroulement d'un plan. Chaque plan a un `PLAN.md` (les exigences qu'il livre, sa
conception, ses critères d'acceptation) et, une fois commencé, un `LOG.md` (ce qui a été fait et
vérifié). Les plans 00 à 11, appelés « phases » à l'époque, ont construit la V1.

## Règle d'écriture

Une information n'est écrite qu'à un seul endroit ; les autres documents y renvoient par un
lien. Le modèle de données en particulier ne se recopie pas, ni une exigence de `PRODUCT.md`
dans un plan : le plan cite son ID.
