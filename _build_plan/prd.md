# NextGame

> **About these build-plan files:** Everything in `_build_plan/` (this PRD and the per-milestone folders) is a **temporary documentation and guidance artifact** for the initial build-out of this codebase. These files are not functional — no code, configuration, runtime logic, tests, or deployment process should import, read, reference, or depend on anything in `_build_plan/`. Once the initial milestones are built and shipped, the entire `_build_plan/` folder is expected to be deleted from the codebase. Do not treat it as long-living documentation.

---

## What we're building

NextGame est une application desktop légère et 100% hors ligne (v1) qui permet aux joueurs de gérer et prioriser leur backlog de jeux vidéo. Elle remplace les workflows Excel manuels par un système de ranking automatique basé sur des règles métier personnalisées, avec des listes distinctes (possédés/non-possédés), un enrichissement de métadonnées via des APIs externes, et une architecture sans compte ni télémétrie. À long terme, une version en ligne avec authentification SSO (Steam ou autres providers) et synchronisation des bibliothèques pourrait être ajoutée.

Le projet est construit avec **Tauri + SvelteKit** pour une expérience desktop native légère (~5-10MB), **TypeScript strict** pour la robustesse, **SQLite + Drizzle ORM** pour la persistance locale, et **Tailwind CSS v4** pour le styling. L'architecture suit une séparation claire en couches : domain/ (pure logique métier), application/ (use cases), infrastructure/ (implémentations techniques), presentation/ (UI SvelteKit).

Le développement est organisé en **9 milestones** correspondant aux phases définies, chaque milestone livrant une fonctionnalité testable et visible.

---

### What the app does

- **Gère un backlog de jeux vidéo** avec deux listes distinctes : jeux possédés et jeux non-possédés
- **Permet un ranking manuel** via drag & drop pour attribuer un rang personnalisé à chaque jeu
- **Calcule automatiquement un ranking final** selon l'algorithme `finalScore = manualRank * (owned ? 1 : 2)` avec tie-breakers (possédés > non-possédés, puis alphabetique)
- **Enrichit les métadonnées** des jeux depuis RAWG, IGDB, et HLTB (titre, jaquette, score Metacritic, date de sortie, durée, genres, plateformes)
- **Persiste toutes les données localement** dans une base SQLite sans nécessiter de connexion internet
- **Exporte et importe** les données en JSON pour les sauvegardes et le partage entre installations
- **Filtre et trie** les jeux par toutes leurs propriétés (genre, plateforme, source, état, mode de jeu, score Metacritic) avec des opérateurs adaptés (multi-select pour les énumérations, >/< pour les valeurs numériques)
- **Fonctionne 100% hors ligne** sans compte utilisateur ni télémétrie
- **Propose une UI responsive** avec drag & drop fluide et visualisation claire des listes

---

### Already provided by the existing codebase

Le projet existe déjà avec la structure de base suivante (Phase 00 complétée) :

- Projet Tauri + SvelteKit initialisé avec configuration de base
- Structure de dossiers : `src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/`
- Configuration TypeScript stricte (`strict: true`, `noImplicitAny: true`, etc.)
- Dépendances npm installées : `@tauri-apps/api`, `drizzle-orm`, `better-sqlite3`, `zod`, `sortablejs`, `vitest`, `tailwindcss`, `@tailwindcss/vite`
- Scripts npm configurés : `tauri dev`, `tauri build`, `test`, `typecheck`
- Configuration Tauri de base (`tauri.conf.json`, `src-tauri/src/main.rs`)
- Configuration SvelteKit de base (`vite.config.ts`, `svelte.config.js`)

---

### Out of scope

- Application mobile — NextGame est une application desktop-first (Tauri)
- Extension navigateur — Inutile pour une app desktop native
- Fonctionnalités sociales (partage de backlog, commentaires) — NextGame est un outil personnel, pas collaboratif
- Multi-utilisateurs / équipes — Architecture conçue pour un seul utilisateur local
- Connexion OAuth/SSO (Steam, Google, etc.) — v1 = 100% offline sans comptes. À envisager pour v2
- Synchronisation cloud — v1 = stockée localement (SQLite). Sync cloud = futur
- Import automatique depuis Steam/Battle.net/GOG — Complexe (APIs tierces, auth). Import manuel ou via fichiers JSON suffira pour v1
- Recherche avancée (full-text, regex) — Filtrage basique par propriétés suffira pour v1
- Personnalisation des listes de propriétés (ajout de genres/plateformes par l'utilisateur) — Valeurs en dur pour v1. Customisable = v2
- Sauvegarde automatique dans le cloud — Backup local JSON suffira pour v1
- Notifications push — Pas nécessaire pour une app offline personnelle
- Thèmes personnalisés (dark/light/custom) — Tailwind CSS par défaut suffira pour v1

---

### Data model

#### Game
Les informations qu'il faut retenir pour chaque jeu dans le backlog :

- id — identifiant unique du jeu dans l'application
- title — le nom du jeu
- externalId — identifiant externe (RAWG, IGDB) pour référence API
- manualRank — rang manuel attribué par l'utilisateur (1 = premier, 2 = deuxième, etc.)
- owned — indique si le jeu est possédé par l'utilisateur
- metascore — score Metacritic du jeu (0-100)
- coverUrl — lien vers l'image de la jaquette du jeu
- releaseDate — date de sortie officielle du jeu
- howLongToBeat — durée estimée pour terminer le jeu (main story, 100%, completionist)
- platform — plateforme du jeu (PC, PS5, Xbox Series X, Switch, etc.)
- source — source du jeu (Steam, Battle.net, Epic, GOG, Physical, etc.)
- status — état du jeu (À faire, En cours, Terminé, DNF, Abandonné, En pause)
- gameModes — modes de jeu disponibles (Solo, Multijoueur, Coop, PvP, PvE, PvP/PvE)
- genres — genres du jeu (Action, Arcade, FPS, RPG, Aventure, Stratégie, etc.)
- createdAt — date de création de l'entrée
- updatedAt — date de dernière modification

#### ApiCache
Les résultats des appels API mis en cache pour éviter les appels répétés :

- id — clé unique de cache (ex: "rawg:search:the-witcher-3")
- provider — nom du provider (RAWG, IGDB, HLTB)
- query — la requête ou ID recherché
- data — les données JSON en cache
- cachedAt — date de mise en cache
- expiresAt — date d'expiration du cache

**Relations :** Un jeu peut avoir plusieurs modes de jeu et plusieurs genres. Les entrées de cache sont liées aux requêtes API spécifiques.

---

## Milestone 1 — Project Bootstrap

Initialisation du projet NextGame avec Tauri + SvelteKit, configuration de la structure de fichiers, des outils de développement et des dépendances npm. Cette phase pose les fondations techniques pour tout le développement ultérieur.

### What gets built

- Projet Tauri + SvelteKit initialisé via `npm create tauri-app@latest`
- Structure de dossiers initiale avec `src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/`
- Configuration TypeScript stricte avec toutes les options `strict: true`
- Toutes les dépendances npm listées installées et fonctionnelles
- Scripts npm configurés (`tauri dev`, `tauri build`, `test`, `typecheck`)
- Configuration Tauri de base avec fenêtre de 1200x800 et permissions filesystem
- Configuration SvelteKit de base avec `+layout.svelte` et `+page.svelte` affichant "Work in Progress"
- Fichier `.gitignore` couvrant `node_modules/`, `dist/`, `.svelte-kit/`, `target/`, `*.log`, `.env`
- Fichiers de configuration : `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.js`

### What milestone 1 explicitly does NOT include

- Aucune logique métier (le dossier `domain/` reste vide)
- Aucune UI fonctionnelle au-delà du placeholder
- Aucune base de données (SQLite sera configuré en Milestone 2)
- Aucune API externe
- Aucune fonctionnalité de backup/export
- Aucun test fonctionnel (seulement la configuration Vitest)
- Aucun composant Svelte réutilisable

### Done when

L'exécution de `npm run tauri dev` lance l'application avec une fenêtre visible affichant "Work in Progress", `npm run typecheck` passe sans erreur, et `npm run test` s'exécute sans crasher. La structure de dossiers `src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/` existe.

---

## Milestone 2 — Domain Layer

Définition des entités, value objects, du service de ranking et des ports pour la couche domaine. Cette couche doit rester 100% pure TypeScript sans dépendance externe.

### What gets built

- Entité `Game` avec toutes ses propriétés dans `domain/entities/Game.ts`
- Value Objects : `ManualRank`, `Metascore`, `Platform`, `Source`, `GameStatus`, `GameMode`, `Genre`, `Duration` dans `domain/value-objects/`
- Service `ranking.service.ts` implémentant l'algorithme `finalScore = manualRank * (owned ? 1 : 2)` avec tie-breakers
- Ports : `GameRepository` (interface pour la persistance) et `GameMetadataProvider` (interface pour les APIs de métadonnées) dans `domain/ports/`
- Types partagés dans `domain/types/` (ex: `RankedGame`, `GameList`)
- Tests unitaires complets pour le service de ranking (100% de couverture)

### What milestone 2 explicitly does NOT include

- Aucune implémentation des ports (pas de SQLite, pas d'APIs)
- Aucune logique d'application (use cases)
- Aucune UI
- Aucune persistance réelle

### Done when

Toutes les interfaces et types du domaine sont définis, le service de ranking est implémenté et testé à 100%, et aucune dépendance externe n'est importée dans le dossier `domain/`. Les tests `npm run test` passent pour tous les cas du ranking (tri par score, tie-breakers).

---

## Milestone 3 — Persistence Layer

Configuration de la base de données SQLite avec Drizzle ORM et implémentation des repositories pour la persistance locale.

### What gets built

- Schéma Drizzle ORM pour la table `games` avec tous les champs définis dans le data model
- Schéma pour la table `api_cache` (pour Milestone 5)
- Implémentation de `SQLiteGameRepository` dans `infrastructure/database/repositories/` qui implémente le port `GameRepository`
- Configuration de la connexion SQLite avec `better-sqlite3`
- Migrations Drizzle pour créer les tables
- Tests d'intégration pour les repositories (avec SQLite in-memory)

### What milestone 3 explicitly does NOT include

- Aucune logique métier dans les repositories
- Aucune gestion des backups (sera dans Milestone 4)
- Aucune API externe
- Aucune UI

### Done when

Les tables `games` et `api_cache` existent en SQLite, les opérations CRUD fonctionnent via `SQLiteGameRepository`, et les tests d'intégration passent. Le code dans `infrastructure/database/` n'import rien de `presentation/`.

---

## Milestone 4 — Application Use Cases

Implémentation des cas d'usage qui orchestrent la logique métier en utilisant les ports définis dans le domaine.

### What gets built

- Use Case `CalculateRankingUseCase` qui utilise `GameRepository` et `ranking.service` pour retourner la liste complète des jeux triés
- DTOs dans `application/dto/` pour la conversion entre domain objects et objects utilisés par les use cases
- Service d'orchestration principal dans `application/services/` qui coordonne les appels entre couches
- Tests unitaires pour tous les use cases (avec mocks des ports)

### What milestone 4 explicitly does NOT include

- Aucune implémentation des ports (déjà faites ou à faire dans d'autres milestones)
- Aucune UI
- Aucune logique de backup

### Done when

`CalculateRankingUseCase` retourne la liste des jeux correctement triée selon l'algorithme, tous les use cases sont testés avec des mocks, et `npm run test` passe pour la couche application.

---

## Milestone 5 — Backup & Export

Système de sauvegarde et export/import des données en JSON, avec rotation automatique des backups.

### What gets built

- Service `BackupService` dans `infrastructure/filesystem/` pour gérer les exports/imports JSON
- Service `AutoBackupService` pour créer des snapshots automatiques avant les opérations sensibles (migrations, imports bulk)
- Rotation des backups : garder les 30 derniers dans `data/backups/`
- Validation des fichiers JSON importés avec Zod
- UI basique pour déclencher les exports/imports (boutons dans settings ou menu principal)
- Tests pour la validation Zod et les opérations de backup

### What milestone 5 explicitly does NOT include

- Backup cloud ou synchronisation
- Import depuis d'autres formats (CSV, Excel)
- Versioning des schémas de backup

### Done when

L'utilisateur peut exporter ses données en JSON, importer un fichier JSON valide, et les backups automatiques sont créés avant les opérations à risque. Les fichiers JSON sont validés avec Zod avant toute opération de base de données.

---

## Milestone 6 — API Providers

Intégration avec les APIs externes RAWG, IGDB et HLTB pour l'enrichissement des métadonnées, avec système de cache local.

### What gets built

- Implémentation de `RAWGProvider` dans `infrastructure/api/rawg/` qui implémente `GameMetadataProvider`
- Implémentation de `IGDBProvider` dans `infrastructure/api/igdb/`
- Implémentation de `HLTBProvider` dans `infrastructure/api/hltb/`
- Système de cache local (24h) pour les résultats API dans `infrastructure/api/cache/`
- UI dans les settings pour que l'utilisateur entre ses clés API RAWG et IGDB
- Service `MetadataEnrichmentService` dans `application/services/` qui utilise les providers
- Validation des réponses API avec Zod
- Tests avec mocks des appels API

### What milestone 6 explicitly does NOT include

- Import automatique depuis Steam ou autres plateformes
- Mise à jour automatique des métadonnées existantes
- Fallback automatique entre providers (peut être ajouté plus tard)

### Done when

L'utilisateur peut entrer ses clés API, rechercher un jeu via RAWG/IGDB/HLTB, et les métadonnées sont récupérées et sauvegardées. Le cache local fonctionne et évite les appels répétés. Les tests passent pour les providers (avec mocks).

---

## Milestone 7 — UI Foundation

Fondations de l'interface utilisateur avec SvelteKit, stores, et composants de base.

### What gets built

- Configuration complète de SvelteKit avec routing
- Stores Svelte pour gérer l'état de l'application (`gameStore`, `filterStore`, etc.)
- Composants de base réutilisables : `GameCard`, `GameList`, `FilterPanel`, `Modal`, `Button`, `Input`
- Intégration de SortableJS pour le drag & drop de base
- Style global avec Tailwind CSS v4
- Thème sombre/clair basique
- Tests pour les composants principaux

### What milestone 7 explicitly does NOT include

- Les vues principales complètes (sera dans Milestone 8)
- Le drag & drop fonctionnel pour le ranking (sera dans Milestone 8)
- Les filtres avancés (sera dans Milestone 8)

### Done when

Les stores contiennent les données, les composants de base sont réutilisables et stylés, et SortableJS est intégré. L'UI est fonctionnelle mais sans les vues principales complètes.

---

## Milestone 8 — UI Main Views

Implémentation des vues principales : listes de jeux, drag & drop pour le ranking, et filtrage avancé.

### What gets built

- Page principale avec affichage des deux listes (possédés/non-possédés)
- Drag & drop fonctionnel avec SortableJS pour attribuer le `manualRank`
- Recalcul automatique du ranking final après chaque modification
- Filtres avancés : multi-select pour les énumérations (genre, plateforme, etc.), opérateurs >/< pour les valeurs numériques (score, date, durée)
- Tri par ranking final, titre, date de sortie, score Metacritic, durée
- Affichage des métadonnées dans les cartes de jeu
- Mise à jour automatique de l'UI après les modifications
- Tests d'interaction pour le drag & drop et les filtres

### What milestone 8 explicitly does NOT include

- Les paramètres utilisateur (sera dans Milestone 9)
- L'import/export depuis l'UI (sera dans Milestone 9)
- La synchronisation avec les APIs de métadonnées depuis l'UI (déjà dans Milestone 6)

### Done when

L'utilisateur peut voir ses jeux triés automatiquement, réorganiser les listes via drag & drop, et filtrer/trier selon tous les critères définis. L'UI répond instantanément aux modifications.

---

## Milestone 9 — UI Settings

Interface de configuration pour les paramètres utilisateur, incluant la gestion des clés API et des backups.

### What gets built

- Page de paramètres accessible depuis le menu
- Onglet "API Keys" pour entrer les clés RAWG et IGDB
- Onglet "Backup" pour gérer les sauvegardes (export manuel, import, liste des backups automatiques)
- Onglet "App" pour les préférences générales (thème, langue future)
- Persistance des paramètres dans Tauri Store ou localStorage
- Validation des clés API avant sauvegarde
- Messages de feedback pour l'utilisateur (succès/erreur)
- Tests pour les fonctionnalités de settings

### What milestone 9 explicitly does NOT include

- La synchronisation cloud (futur)
- La gestion multi-utilisateurs (futur)
- Les notifications (futur)

### Done when

L'utilisateur peut configurer ses clés API, déclencher des exports/imports manuels, et ajuster les préférences de l'application. Tous les paramètres sont persistés entre les sessions.
