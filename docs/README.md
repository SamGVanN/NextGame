# Documentation — NextGame

## Organisation

```
docs/
├── REFERENCE/     Ce qui est vrai pour tout le projet
├── DEVELOPMENT/   Comment travailler
└── PRD/           Le plan, phase par phase, et son avancement
```

## REFERENCE — ce qui fait foi

| Document | Contenu |
|---|---|
| [project.md](./REFERENCE/project.md) | Pourquoi le projet existe, fonctionnalités v1, philosophie |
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

## PRD — le plan

[PRD/README.md](./PRD/README.md) : tableau d'avancement, ordre des phases, déroulement d'une
phase. Chaque phase a un `PRD.md` (ce qu'il faut faire) et, une fois commencée, un `LOG.md`
(ce qui a été fait et vérifié).

## Règle d'écriture

Une information n'est écrite qu'à un seul endroit ; les autres documents y renvoient par un
lien. Le modèle de données en particulier ne se recopie pas.
