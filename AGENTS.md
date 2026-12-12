# NextGame — Instructions pour les agents IA

> Fichier unique d'instructions pour tous les agents (Claude, Copilot, Cursor, Vibe…).
> `CLAUDE.md`, `.github/copilot-instructions.md` et `.vibe/instructions.md` renvoient ici.

NextGame est une application de bureau (Tauri 2 + SvelteKit + TypeScript) qui gère et classe un
backlog de jeux vidéo. Elle remplace un classeur Excel. Projet personnel : simple avant tout.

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

## Avant chaque commit

```bash
npm run check          # typecheck + tests
npm run test:coverage  # couverture, 100 % sur le classement
```

Messages de commit : voir [git.md](docs/REFERENCE/git.md).

## Erreurs

Une erreur n'est jamais masquée : soit l'utilisateur la voit avec un message qui dit quoi faire,
soit elle remonte. On corrige la cause, pas le symptôme.
