# NextGame — Instructions pour les agents IA

> Fichier unique d'instructions pour tous les agents (Claude, Copilot, Cursor, Vibe…).
> `CLAUDE.md`, `.github/copilot-instructions.md` et `.vibe/instructions.md` renvoient ici.

NextGame est une application de bureau (Tauri 2 + SvelteKit + TypeScript) qui gère et classe un
backlog de jeux vidéo. Elle remplace un classeur Excel. Projet personnel : simple avant tout.

## À lire avant de travailler

1. [docs/PRODUCT.md](docs/PRODUCT.md) : ce que le produit fait et doit faire, exigence par
   exigence (✅ livré, ⏳ prévu). **Seule** liste des fonctionnalités.
2. [docs/PLANS/README.md](docs/PLANS/README.md) : quand un changement a besoin d'un plan,
   l'avancement des plans, leur déroulement et les règles contre la dérive.
3. [docs/REFERENCE/domain-model.md](docs/REFERENCE/domain-model.md) : **seule** description du
   modèle de données.
4. [docs/REFERENCE/ranking-rules.md](docs/REFERENCE/ranking-rules.md) : le classement, cœur du
   projet.
5. [docs/REFERENCE/architecture.md](docs/REFERENCE/architecture.md) : couches, exécution dans
   Tauri, plugins.
6. Le `PLAN.md` du plan en cours, s'il y en a un, et les `LOG.md` des plans précédents.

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
5. **Rester dans le périmètre** : les exigences de [PRODUCT.md](docs/PRODUCT.md) et, pour un
   plan, son `PLAN.md`. Une exigence ajoutée ou modifiée, comme un changement de périmètre d'un
   plan (noté dans la section prévue du `PLAN.md`), est validée par le propriétaire du projet.
   Tout changement de comportement du produit met `PRODUCT.md` à jour dans la même branche.
6. **Les listes paramétrables (plateformes, sources, genres) ne se suppriment jamais** : elles
   s'archivent.
7. **Ne rien affirmer qui n'a pas été vérifié** : un critère d'acceptation n'est coché, et une
   exigence de `PRODUCT.md` ne passe à ✅, qu'après avoir exécuté la vérification ; les écarts
   vont dans le `LOG.md`.
8. **Un plan se développe sur sa branche `plan/XX-nom`** et n'est fusionné dans `main`
   qu'une fois sa définition de terminé atteinte : **tous** les critères d'acceptation de son
   `PLAN.md` sont cochés et ses exigences sont à ✅ dans `PRODUCT.md` (voir
   [docs/PLANS/README.md](docs/PLANS/README.md#définition-de-terminé)).
9. **Le `PLAN.md` du plan est tenu à jour** : chaque critère vérifié y est coché dès la
   vérification, la preuve allant dans le `LOG.md`. À la fin de chaque session de travail,
   même si le plan n'est pas fini, `PLAN.md`, `LOG.md` et le tableau d'avancement sont mis à
   jour et commités sur la branche du plan.
10. **Tout changement visible par l'utilisateur met [CHANGELOG.md](CHANGELOG.md) à jour**, dans
    la section « Non publié », dans la même branche que le changement (skill
    [update-changelog](.claude/skills/update-changelog/SKILL.md)). Le workflow de release en
    tire les notes de chaque version et s'arrête si elles manquent.

## Skills

Les skills du projet sont dans `.claude/skills/<nom>/SKILL.md`, au format standard Agent
Skills : Claude Code et OpenCode les chargent seuls. Un agent qui ne les charge pas lit le
`SKILL.md` concerné et suit ses instructions quand la situation correspond :

| Skill | Quand l'utiliser |
|---|---|
| [dependency-compatibility](.claude/skills/dependency-compatibility/SKILL.md) | Une dépendance npm ou Rust est ajoutée, mise à jour ou remplacée |
| [update-developer-docs](.claude/skills/update-developer-docs/SKILL.md) | Les prérequis, versions d'outils ou commandes de build et de lancement changent |
| [update-changelog](.claude/skills/update-changelog/SKILL.md) | Un changement est visible par l'utilisateur (fonctionnalité, correction, interface, installation) : avant de commiter ou de fusionner |
| [prepare-release](.claude/skills/prepare-release/SKILL.md) | Le propriétaire veut publier une nouvelle version |

Un nouveau skill va dans `.claude/skills/<nom>/SKILL.md`, avec un `name` en kebab-case égal au
nom du dossier, et s'ajoute à ce tableau.

## Avant chaque commit

```bash
npm run check          # typecheck + tests
npm run test:coverage  # couverture, 100 % sur le classement
```

Et, si le changement se voit dans l'application : une entrée sous « Non publié » dans
[CHANGELOG.md](CHANGELOG.md).

Messages de commit : voir [git.md](docs/REFERENCE/git.md).

## Erreurs

Une erreur n'est jamais masquée : soit l'utilisateur la voit avec un message qui dit quoi faire,
soit elle remonte. On corrige la cause, pas le symptôme.
