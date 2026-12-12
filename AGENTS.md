# NextGame — Instructions pour les agents IA

> Fichier unique d'instructions pour tous les agents (Claude, Copilot, Cursor, Vibe…).
> `CLAUDE.md`, `.github/copilot-instructions.md` et `.vibe/instructions.md` renvoient ici.

NextGame est une application de bureau (Tauri 2 + SvelteKit + TypeScript) qui gère et classe un
backlog de jeux vidéo. Elle remplace un classeur Excel. Projet personnel : simple avant tout.

Un seul utilisateur, hors ligne la plupart du temps, une seule fenêtre : pas de code ni de
garde-fou pour un cas qu'un humain seul ne peut pas provoquer (deux actions dans la même
seconde, accès concurrents, sessions multiples). Les vraies protections des données
(validation complète, sauvegarde avant remplacement, transactions) restent obligatoires.

## À lire avant de travailler

1. [docs/PRD/README.md](docs/PRD/README.md) : le plan, l'avancement des phases, le déroulement
   d'une phase et les règles contre la dérive.
2. [docs/REFERENCE/domain-model.md](docs/REFERENCE/domain-model.md) : **seule** description du
   modèle de données.
3. [docs/REFERENCE/ranking-rules.md](docs/REFERENCE/ranking-rules.md) : le classement, cœur du
   projet.
4. [docs/REFERENCE/architecture.md](docs/REFERENCE/architecture.md) : couches, exécution dans
   Tauri, plugins.
5. Le `PRD.md` de la phase en cours et les `LOG.md` des phases précédentes.

Selon la tâche : [coding-standards.md](docs/REFERENCE/coding-standards.md),
[git.md](docs/REFERENCE/git.md), [testing.md](docs/DEVELOPMENT/testing.md),
[data-safety.md](docs/DEVELOPMENT/data-safety.md),
[api-providers.md](docs/DEVELOPMENT/api-providers.md),
[development.md](docs/DEVELOPMENT/development.md) (installation et commandes).

## Règles absolues

1. **`src/domain/` n'a aucune dépendance** : ni SQLite, ni Tauri, ni Svelte, ni fetch, ni Zod.
2. **Le classement n'est calculé que dans `src/domain/services/ranking.service.ts`**, et reste
   couvert à 100 % par les tests.
3. **Respecter les couches** : l'interface n'importe jamais `infrastructure/` (seul
   `src/composition-root.ts` le fait).
4. **Tout le code applicatif tourne dans la webview** : pas de module Node natif dans
   l'application (`better-sqlite3` est réservé aux tests).
5. **Rester dans le périmètre du PRD de la phase.** Un changement de périmètre se note dans la
   section prévue du PRD et doit être validé par le propriétaire du projet.
6. **Les listes paramétrables (plateformes, sources, genres) ne se suppriment jamais** : elles
   s'archivent.
7. **Ne rien affirmer qui n'a pas été vérifié** : un critère d'acceptation n'est coché qu'après
   avoir exécuté la vérification ; les écarts vont dans le `LOG.md`.
8. **Une phase se développe sur sa branche `phase/XX-nom`** et n'est fusionnée dans `main`
   qu'une fois sa définition de terminé atteinte : **tous** les critères d'acceptation de son
   `PRD.md` sont cochés (voir [docs/PRD/README.md](docs/PRD/README.md#définition-de-terminé)).
9. **Le `PRD.md` de la phase est tenu à jour** : chaque critère vérifié y est coché dès la
   vérification, la preuve allant dans le `LOG.md`. À la fin de chaque session de travail,
   même si la phase n'est pas finie, `PRD.md`, `LOG.md` et le tableau d'avancement sont mis à
   jour et commités sur la branche de la phase.

## Skills

Les skills du projet sont dans `.claude/skills/<nom>/SKILL.md`, au format standard Agent
Skills : Claude Code et OpenCode les chargent seuls. Un agent qui ne les charge pas lit le
`SKILL.md` concerné et suit ses instructions quand la situation correspond :

| Skill | Quand l'utiliser |
|---|---|
| [dependency-compatibility](.claude/skills/dependency-compatibility/SKILL.md) | Une dépendance npm ou Rust est ajoutée, mise à jour ou remplacée |
| [update-developer-docs](.claude/skills/update-developer-docs/SKILL.md) | Les prérequis, versions d'outils ou commandes de build et de lancement changent |

Un nouveau skill va dans `.claude/skills/<nom>/SKILL.md`, avec un `name` en kebab-case égal au
nom du dossier, et s'ajoute à ce tableau.

## Avant chaque commit

```bash
npm run check          # typecheck + tests
npm run test:coverage  # couverture, 100 % sur le classement
```

Messages de commit : voir [git.md](docs/REFERENCE/git.md).

## Erreurs

Une erreur n'est jamais masquée : soit l'utilisateur la voit avec un message qui dit quoi faire,
soit elle remonte. On corrige la cause, pas le symptôme.
