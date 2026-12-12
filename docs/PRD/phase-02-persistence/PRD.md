# PRD — Phase 02 : Persistance

## Objectif

Enregistrer jeux et listes paramétrables dans SQLite, depuis la webview, via
`tauri-plugin-sql` et Drizzle (`sqlite-proxy`). Voir [architecture.md](../../REFERENCE/architecture.md#accès-à-la-base).

## Dépendances

Phase 01 (révisée) : le domaine et ses ports doivent correspondre à
[domain-model.md](../../REFERENCE/domain-model.md).

## Périmètre

### Mise en place

- Rust : `tauri-plugin-sql` (feature `sqlite`), enregistré dans `main.rs`, migrations
  embarquées. Permissions SQL minimales dans `capabilities/default.json`.
- npm : `@tauri-apps/plugin-sql`. `better-sqlite3` et `@types/better-sqlite3` passent en
  `devDependencies` (tests uniquement).
- `drizzle.config.ts` : schéma `src/infrastructure/database/schema.ts`, migrations générées
  dans `src/infrastructure/database/migrations/`.
- Connexion : `src/infrastructure/database/connection.ts` ouvre `sqlite:nextgame.db` et
  fournit une instance Drizzle `sqlite-proxy`.

### Schéma

| Table | Contenu |
|---|---|
| `platforms`, `sources`, `genres` | `id`, `label` (unique, insensible à la casse), `archived`, `sort_order` |
| `games` | Champs de `Game` en snake_case. `platform_id` et `source_id` en clés étrangères. `game_modes` en JSON. Dates en texte ISO 8601. Booléens en entier 0/1 |
| `game_genres` | `game_id`, `genre_id` (clés étrangères, clé primaire composée), `position` (ordre des genres du jeu) |

- Clés étrangères actives (`PRAGMA foreign_keys = ON`) sur chaque connexion.
- Aucune suppression en cascade vers les listes : elles ne se suppriment pas.
- Une migration insère les valeurs initiales des trois listes (voir domain-model.md).

### Repositories (`src/infrastructure/database/repositories/`)

- `SqliteGameRepository` implémente `GameRepository`, genres compris (table `game_genres`).
- `SqliteReferenceListRepository` implémente `ReferenceListRepository`, paramétré par table.
- Chaque ligne lue est convertie par les factories du domaine : une donnée corrompue lève une
  erreur au lieu d'entrer dans l'application.

### Atomicité (à traiter en premier)

`saveAll` et `replaceAll` doivent être atomiques. Le plugin SQL utilise un pool de connexions :
un `BEGIN` et un `COMMIT` envoyés en deux appels peuvent partir sur deux connexions
différentes. Commencer la phase par un essai :

1. vérifier si une transaction tient sur plusieurs appels au plugin ;
2. sinon, envoyer les requêtes groupées dans un seul appel (`batch` de `sqlite-proxy`) ;
3. sinon, ajouter une petite commande Rust qui exécute un lot de requêtes dans une transaction.

Le choix retenu et sa justification vont dans le LOG.

## Hors périmètre

Use cases, sauvegardes (phase 04), appels d'API, interface.

## Critères d'acceptation

- [x] Les tests des repositories tournent sur SQLite en mémoire (`better-sqlite3` derrière
  `sqlite-proxy`) et couvrent chaque méthode des deux ports.
- [x] Un jeu enregistré puis relu est identique (tous les champs, genres et modes compris).
- [x] Un test prouve qu'un `saveAll` ou un `replaceAll` qui échoue au milieu ne modifie rien.
- [x] Un test prouve que les clés étrangères sont actives (référence vers une plateforme
  inexistante refusée).
- [x] Les trois listes contiennent les valeurs initiales sur une base neuve.
- [ ] `npm run tauri dev` : un jeu créé depuis la console de la webview survit à un
  redémarrage de l'application.
- [x] L'emplacement réel de `nextgame.db` est documenté dans
  [data-safety.md](../../DEVELOPMENT/data-safety.md).
- [x] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Atomicité : commande Rust `run_batch` (option 3) retenue sans coder les essais 1 et 2 | Le code de `tauri-plugin-sql` 2.7.0 n'expose ni transaction ni lot, et chaque appel part sur une connexion du pool : les options 1 et 2 ne peuvent pas être fiables. La preuve est dans le LOG. Validé par le propriétaire du projet |
| 2026-12-12 | Colonne `position` dans `game_genres` | Sans elle, l'ordre de `genreIds` n'est pas conservé et un jeu relu n'est pas identique. Validé par le propriétaire du projet |
| 2026-12-12 | `src/composition-root.ts` minimal (repositories exposés sur `window.__nextgame` en développement seulement) et `src/routes/+layout.ts` (`ssr = false`) | Nécessaires au critère « jeu créé depuis la console ». La phase 06 les étend. Validé par le propriétaire du projet |
| 2026-12-12 | Aucune contrainte `CHECK` en base | Le domaine fait foi et revérifie chaque ligne lue ; ne pas maintenir les règles à deux endroits. Validé par le propriétaire du projet |
