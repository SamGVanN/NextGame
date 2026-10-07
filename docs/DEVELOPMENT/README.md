# Référence — NextGame

> **Documentation de référence obligatoire** pour comprendre et travailler sur NextGame.

Ce dossier contient les **documents fondamentaux** qui définissent :
- **Pourquoi** le projet existe (philosophie, objectifs)
- **Quoi** construire (entités, services, algorithmes)
- **Comment** structurer le code (architecture, conventions)

---

## 📚 Documents de Référence

| Document | Description | Priorité | Temps de lecture |
|----------|-------------|----------|-----------------|
| [project.md](./project.md) | Manifest du projet, philosophie, objectifs | ⭐⭐⭐ **CRITICAL** | 5 min |
| [architecture.md](./architecture.md) | Structure des couches, règles de dépendances, technologie | ⭐⭐⭐ **CRITICAL** | 5 min |
| [ranking-rules.md](./ranking-rules.md) | **LE COEUR** — Algorithme de ranking, interfaces | ⭐⭐⭐ **CRITICAL** | 5 min |
| [domain-model.md](./domain-model.md) | Entités, value objects, schéma de domaine | ⭐⭐⭐ | 10 min |
| [coding-standards.md](./coding-standards.md) | Conventions TypeScript, naming, style | ⭐⭐ | 5 min |
| [git.md](./git.md) | Conventions Git, branching, commits | ⭐⭐ | 5 min |

---

## 🎯 Ordre de Lecture Recommandé

1. **Lisez d'abord ces 3 fichiers (15 min total)** :
   - `project.md` — Comprendre **pourquoi** NextGame existe
   - `architecture.md` — Comprendre **comment** le projet est structuré
   - `ranking-rules.md` — Comprendre **le cœur** de la logique métier

2. **Puis lisez selon votre besoin** :
   - Développeur backend : `domain-model.md` → `coding-standards.md`
   - Développeur frontend : `architecture.md` → `coding-standards.md`
   - Contributeur Git : `git.md`

---

## 📖 Sommaire des Documents

### 🎯 [project.md](./project.md)
**Manifest du projet**
- Purpose : Pourquoi NextGame existe
- Philosophie : "As simple as possible, but scalable enough"
- Core Value Proposition : Gestion de backlog avec ranking automatique
- Key Features : Liste des fonctionnalités principales
- Non-Goals : Ce que NextGame ne fera **jamais**

### 🏗️ [architecture.md](./architecture.md)
**Structure des couches**
- Diagramme de l'architecture en couches
- Règles de dépendances (domain → application → presentation ← infrastructure)
- Structure des dossiers (`src/domain/`, `src/application/`, etc.)
- Technologie stack (Tauri, SvelteKit, TypeScript, SQLite, Drizzle)
- Règles **absolues** à ne jamais briser

### ⭐ [ranking-rules.md](./ranking-rules.md)
**LE COEUR DU PROJET**
- Algorithme de ranking : `finalScore = manualRank * (owned ? 1 : 2)`
- Règles de tri : finalScore ASC, puis owned DESC, puis title ASC
- Tie-breakers : comment gérer les égalités
- **Doit être 100% couvert par des tests**
- Exemples concrets

### 📦 [domain-model.md](./domain-model.md)
**Modèle de domaine**
- Entité principale : `Game` (tous les champs, types)
- Value Objects : `ManualRank`, `Metascore`, `HLTB`
- Invariants : règles de validation
- Types : `RankedGame`, `GameList`, `GameMetadata`, `HLTBData`

### 📜 [coding-standards.md](./coding-standards.md)
**Conventions de code**
- Configuration TypeScript : `strict: true` obligatoire
- Style : interfaces vs classes, branded types, Zod
- Anti-patterns : `any`, type assertions, `as`
- Naming conventions : fichiers, classes, fonctions

### 🌿 [git.md](./git.md)
**Workflow Git**
- Branching : `phase/XX-name`, `feature/...`, `fix/...`
- Commits : format `type(scope): message`
- Pull Requests : règles de validation
- .gitignore : fichiers à exclure

---

## 🔗 Liens Vers d'Autres Sections

- [PRD (Product Requirements Documents)](../PRD/README.md) — Spécifications par phase
- [Développement (Guides pratiques)](../DEVELOPMENT/README.md) — Testing, data safety, etc.
- [Implementation Plan](../../implementation-plan/index.md) — Briefs techniques par phase

---

## ⚠️ Règles Absolues (Rappel)

1. **Domain layer purity** : `domain/` doit avoir **ZERO dépendances** (pas de SQLite, Svelte, Tauri, fetch)
2. **Ranking is king** : L'algorithme dans `ranking-rules.md` doit **TOUJOURS** être correct
3. **Layers matter** : Respecter la direction des dépendances (domain → application → presentation ← infrastructure)
4. **Test the ranking** : 100% de couverture pour la logique de ranking
5. **Follow the phases** : Ne **JAMAIS** sauter une phase

---

*Last updated: 2026-10-07*  
*Structure version: 1.0*
