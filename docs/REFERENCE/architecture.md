# Architecture — NextGame

## Pile technique

| Rôle | Outil | Détails |
|---|---|---|
| Fenêtre native | Tauri 2, avec un peu de Rust (fenêtre, plugins, migrations), sans logique métier | [Où tourne le code](#où-tourne-le-code) |
| Langage | TypeScript strict, exécuté dans la webview | [Où tourne le code](#où-tourne-le-code) |
| Interface | SvelteKit en SPA + Svelte 5 (runes) | [SvelteKit](#sveltekit) |
| Style | Tailwind CSS v4 (configuration dans le CSS, pas de `tailwind.config.js`) | |
| Base | SQLite via `tauri-plugin-sql`, Drizzle ORM (`sqlite-proxy`), migrations `drizzle-kit` | [Accès à la base](#accès-à-la-base) |
| Validation | Zod, dans `application/` et `infrastructure/` uniquement | [Rôle de chaque couche](#rôle-de-chaque-couche) |
| Glisser-déposer | SortableJS | |
| HTTP, fichiers, paramètres, mises à jour | Plugins Tauri | [Plugins Tauri utilisés](#plugins-tauri-utilisés) |

Les versions sont dans `package.json` et `src-tauri/Cargo.toml`. Les outils de développement
(Node, Vite, `svelte-check`, release) et leurs commandes sont dans
[development.md](../DEVELOPMENT/development.md), ceux des tests (Vitest, Testing Library,
`happy-dom`, `better-sqlite3`) dans [testing.md](../DEVELOPMENT/testing.md).

---

## Où tourne le code

NextGame est une application Tauri 2. **Tout le code applicatif est en TypeScript et s'exécute
dans la fenêtre (webview)** : domaine, use cases, accès aux données, appels d'API, interface.
Il n'y a pas de Node.js dans l'application livrée.

Rust se limite à :

- la fenêtre et son cycle de vie ;
- l'enregistrement des plugins Tauri ;
- l'embarquement des migrations SQL (plugin SQL) ;
- l'installation des mises à jour (plugin updater, qui vérifie leur signature) ;
- la copie de la base avant l'application de migrations en attente
  (`src-tauri/src/pre_migration_backup.rs`, voir
  [data-safety.md](../DEVELOPMENT/data-safety.md#sauvegardes-automatiques)).

Cible : 90 % TypeScript, 10 % Rust. Aucune logique métier en Rust.

### Plugins Tauri utilisés

| Besoin | Plugin | Pourquoi |
|---|---|---|
| Base SQLite | `tauri-plugin-sql` (feature `sqlite`) | La webview n'a pas accès au disque ni aux modules natifs |
| Appels RAWG, IGDB | `tauri-plugin-http` | Évite les blocages CORS de la webview ; URLs autorisées dans `capabilities/` |
| Fichiers de backup | `tauri-plugin-fs` | Lecture et écriture dans le dossier de données de l'app |
| Choisir un fichier à importer ou exporter | `tauri-plugin-dialog` | Boîtes de dialogue natives, derrière le port `FileDialog` de l'application |
| Paramètres et clés d'API | `tauri-plugin-store` | Fichier JSON dans le dossier de données de l'app |
| Ouvrir une page dans le navigateur (RAWG, console Twitch, recherche HowLongToBeat, releases de NextGame) | `tauri-plugin-opener` | La fenêtre n'ouvre pas les liens externes ; seules les pages de `src/presentation/links.ts` sont autorisées (`https://rawg.io/`, `https://rawg.io/apidocs`, `https://dev.twitch.tv/console`, la recherche `https://howlongtobeat.com/?q=*`, la page des releases et celle de chaque version, `…/releases/tag/v*`), par le port `LinkOpener`, et le script qui ouvre seul les liens `target="_blank"` est désactivé pour qu'un échec s'affiche |
| Chercher, télécharger et installer une nouvelle version | `tauri-plugin-updater` | Lit `latest.json` de la dernière release GitHub publiée (`plugins.updater` de `tauri.conf.json`), vérifie la signature de l'installateur avec la clé publique embarquée (`requireSignedVersion` : elle doit nommer la version annoncée), puis l'installe ; c'est lui qui contacte GitHub, pas le plugin HTTP. Port `UpdateChecker` (plan 13) |
| Redémarrer après une mise à jour | `tauri-plugin-process` | Seule la permission `process:allow-restart` est accordée |

Chaque plugin n'est ajouté que dans la phase qui en a besoin, avec les permissions minimales
dans `src-tauri/capabilities/default.json`.

### Accès à la base

Drizzle ORM avec le driver **`sqlite-proxy`** : Drizzle construit les requêtes en TypeScript,
le plugin SQL les exécute. Les migrations sont générées par `drizzle-kit` puis embarquées dans
Rust et appliquées par le plugin au démarrage.

`better-sqlite3` n'est **jamais** utilisé par l'application : c'est un module natif Node, il ne
peut pas tourner dans la webview. Il sert uniquement en dépendance de dev, pour exécuter les
tests des repositories sur une base SQLite en mémoire derrière le même driver `sqlite-proxy`.

---

## Couches

```
src/
├── domain/          Entités, value objects, règles, ports. Aucune dépendance.
├── application/     Use cases, DTO, validation des entrées (Zod), ports techniques (paramètres).
├── infrastructure/  Implémentations des ports : SQLite, API, fichiers, paramètres.
├── presentation/    Composants Svelte, stores, styles.
├── routes/          Routes SvelteKit (fines : elles assemblent des composants).
└── composition-root.ts  Seul endroit qui instancie l'infrastructure et la branche aux use cases.
```

### Dépendances autorisées

| Couche | Peut importer |
|---|---|
| `domain/` | rien |
| `application/` | `domain/` |
| `infrastructure/` | `domain/`, `application/` |
| `presentation/`, `routes/` | `application/`, `domain/`, `composition-root.ts` |
| `composition-root.ts` | tout |

Interdits : `presentation/` ou `routes/` qui importent `infrastructure/` directement, et toute
dépendance circulaire.

### Rôle de chaque couche

- **domain** : la vérité métier ([domain-model.md](./domain-model.md),
  [ranking-rules.md](./ranking-rules.md)). Testable sans mock.
- **application** : un use case par action utilisateur (ajouter un jeu, réordonner, archiver
  une plateforme…). Valide les entrées venues de l'interface avec Zod, appelle le domaine
  (dont la renumérotation des rangs), persiste via les ports.
- **infrastructure** : traduit entre le domaine et l'extérieur (lignes SQL, JSON d'API,
  fichiers). Valide avec Zod tout ce qui vient de l'extérieur (réponses d'API, fichiers de
  backup) avant de créer des objets du domaine.
- **presentation** : affiche et déclenche des use cases. Ne calcule jamais le classement.

---

## SvelteKit

- Application monopage (SPA) : `adapter-static` avec `fallback: 'index.html'`, et
  `export const ssr = false` dans `src/routes/+layout.ts` (les API Tauri n'existent pas côté
  serveur).
- **Svelte 5** : runes (`$state`, `$derived`, `$props`), snippets, `onclick`. Pas de syntaxe
  Svelte 4 (`export let`, `$:`, `on:click`, `createEventDispatcher`, `<slot />`).
- Les composants vivent dans `src/presentation/components/`, importés via l'alias
  `$presentation` (déclaré dans `svelte.config.js`).
- Les textes affichés viennent du dictionnaire `src/presentation/i18n/` : anglais en V1,
  traduction prévue après la V1 (voir [coding-standards.md](./coding-standards.md#textes-de-linterface)).
  Les erreurs des use cases ont un message technique en anglais ; la présentation les traduit
  en un message qui dit quoi faire, et ne les masque jamais.
