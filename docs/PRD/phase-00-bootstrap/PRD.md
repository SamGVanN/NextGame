# PRD — Phase 00 : Project Bootstrap

## 📌 Résumé

Initialiser le projet NextGame avec Tauri + SvelteKit, configurer la structure de fichiers, les outils de développement et les dépendances npm. Cette phase pose les fondations techniques pour tout le développement ultérieur.

---

## 🎯 Contexte

**Problème** : Le projet n'existe pas encore. Nous devons créer une application desktop cross-platform (Windows/macOS/Linux) avec :
- Une interface moderne (SvelteKit)
- Une shell native légère (Tauri)
- Une structure de code maintenable et scalable

**Pourquoi Tauri + SvelteKit ?** :
- Tauri offre une shell native légère (~5-10MB) vs Electron (~100MB+)
- SvelteKit permet un routing moderne et une bonne organisation des composants
- TypeScript strict pour la sécurité et la maintenabilité

**Statut** : Phase initiale, **doit être complétée en premier** avant toute autre phase.

---

## ✅ In Scope

### Livrables Techniques
- [ ] Projet Tauri + SvelteKit initialisé avec `npm create tauri-app@latest`
- [ ] Structure de dossiers initiale :
  ```
  NextGame/
  ├── src/
  │   ├── domain/
  │   ├── application/
  │   ├── infrastructure/
  │   └── presentation/
  ├── src-tauri/
  │   ├── src/
  │   │   └── main.rs
  │   └── tauri.conf.json
  ├── docs/
  ├── implementation-plan/
  └── .ia/
  ```
- [ ] Configuration TypeScript : `strict: true`, `noImplicitAny: true`, `strictNullChecks: true`
- [ ] Dépendances npm installées :
  - `@tauri-apps/api` (pour les appels Tauri depuis le frontend)
  - `drizzle-orm` + `better-sqlite3` (pour SQLite)
  - `zod` (pour la validation)
  - `sortablejs` (pour le drag & drop)
  - `vitest` (pour les tests)
  - `tailwindcss` (pour le styling)
  - `@tailwindcss/vite` (plugin Tailwind)
- [ ] Scripts npm configurés :
  - `npm run tauri dev` (démarrage dev)
  - `npm run tauri build` (build production)
  - `npm run test` (exécution des tests)
  - `npm run test:watch` (mode watch)
  - `npm run typecheck` (vérification TypeScript)
- [ ] Fichier `.gitignore` initial avec :
  - `node_modules/`
  - `dist/`
  - `.svelte-kit/`
  - `target/` (Tauri)
  - `*.log`
  - `.env`
  - `data/backups/*.json` (optionnel - au choix de l'utilisateur)

### Configuration Tauri
- [ ] `tauri.conf.json` configuré avec :
  - `identifier`: `com.nextgame.app`
  - `productName`: `NextGame`
  - `version`: `1.0.0`
  - Window config: titre, dimensions (1200x800 recommandé), résizable
  - `allowlist` pour les permissions filesystem (accès à `appDataDir`)
- [ ] `src-tauri/src/main.rs` avec setup de base (fenêtre, plugins)

### Configuration SvelteKit
- [ ] `src/routes/+layout.svelte` de base
- [ ] `src/routes/+page.svelte` avec un message "Work in Progress"
- [ ] `src/app.html` avec balises meta de base
- [ ] `vite.config.ts` configuré pour Tauri

### Fichiers de Configuration
- [ ] `package.json` avec toutes les dépendances et scripts
- [ ] `tsconfig.json` avec `strict: true`
- [ ] `vitest.config.ts` pour les tests
- [ ] `tailwind.config.js` avec purge CSS activé

---

## ❌ Out of Scope

- [ ] Aucune logique métier (domain/ reste vide pour l'instant)
- [ ] Aucune UI fonctionnelle (seulement un placeholder)
- [ ] Aucune base de données (SQLite sera configuré en Phase 02)
- [ ] Aucune API externe
- [ ] Aucune fonctionnalité de backup/export
- [ ] Aucun test fonctionnel (seulement la configuration Vitest)
- [ ] Aucun composant Svelte réutilisable

---

## 👥 Personas / Users

| Persona | Besoin | Fréquence |
|---------|--------|-----------|
| **Développeur** | Avoir un environnement de dev prêt à coder | Daily |
| **Développeur** | Pouvoir lancer l'app avec `npm run tauri dev` | Daily |
| **Développeur** | Avoir TypeScript strict pour éviter les bugs | Always |

---

## 🔄 User Flows (pour le développeur)

### Flow 1 : Setup initial
```
1. Cloner le repo
2. Exécuter `npm install`
3. Exécuter `npm run tauri dev`
4. Voir la fenêtre Tauri s'ouvrir avec "Work in Progress"
```

### Flow 2 : Vérification avant commit
```
1. Exécuter `npm run typecheck`
2. Exécuter `npm run test`
3. Corriger les erreurs si nécessaire
4. Committer avec un message suivant les conventions
```

---

## 🏗️ Data Model

**Aucun** pour cette phase (la base de données sera définie en Phase 02).

---

## 🔌 Intégrations Externes

| Service | Usage | Clé requise | Stockage |
|---------|-------|-------------|----------|
| **NPM Registry** | Installation des dépendances | Non | Non applicable |
| **Tauri** | Shell native | Non | Configuration locale |

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] `npm install` s'exécute sans erreur
- [ ] `npm run tauri dev` lance l'application avec une fenêtre visible
- [ ] La fenêtre affiche "Work in Progress" ou similaire
- [ ] `npm run typecheck` passe sans erreur
- [ ] `npm run test` s'exécute (peut avoir 0 tests, mais ne doit pas crasher)

### Technique
- [ ] La structure de dossiers `src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/` existe
- [ ] `tsconfig.json` a `strict: true`
- [ ] Toutes les dépendances listées dans `package.json` sont installables
- [ ] `tauri.conf.json` est valide JSON
- [ ] `.gitignore` couvre tous les fichiers générés

### Documentation
- [ ] Un `README.md` à la racine existe avec les commandes de base
- [ ] La structure du projet est documentée dans `.ia/architecture.md`

---

## ⚠️ Contraintes Techniques

- **Ne pas utiliser** `any` type dans TypeScript
- **Ne pas utiliser** `as` type assertions (sauf absolue nécessité)
- **Tauri** : Garder Rust minimal (90% TypeScript / 10% Rust)
- **Structure** : Respecter exactement la structure définie dans `.ia/architecture.md`
- **Nommage** : Suivre les conventions dans `.ia/coding-standards.md`

---

## 📅 Planning & Dépendances

### Dépendances
- **Aucune** (phase initiale)

### Bloque
- ✅ **Phase 01** (Domain Layer)
- ✅ **Phase 02** (Persistence Layer)
- ✅ Toutes les autres phases

### Parallélisation
- ❌ **Non parallélisable** - Doit être complétée avant toute autre phase

### Estimation
- **Complexité** : Moyenne (setup initial peut avoir des problèmes de configuration)
- **Temps estimé** : 2-4 heures (selon familiarité avec Tauri/SvelteKit)
- **Nombre de commits** : 3-5

---

## 📚 Références

- [Tauri Documentation](https://tauri.app/v2/start/)
- [SvelteKit Documentation](https://kit.svelte.dev/)
- [TypeScript Strict Config](https://www.typescriptlang.org/tsconfig#strict)
- `.ia/architecture.md` (structure du projet)
- `.ia/development.md` (workflow)

---

## 🎯 Next Steps

Une fois cette phase complétée et mergée sur `main` :
1. Créer une branche `phase/01-domain`
2. Commencer **Phase 01 : Domain Layer**

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
