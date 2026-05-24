
# 🎮 Gaming Priority App — Technical Discussion Summary (Markdown)

## 1. 🎯 Contexte du besoin
Tu utilises aujourd’hui un fichier **Excel xlsm** avec macros pour gérer une *gaming priority list* comprenant :

- Une liste des **jeux possédés** (tri manuel)
- Une liste des **jeux non possédés** (tri manuel)
- Une vue combinée avec un **classement final** basé sur :
  - `position * poids`
  - poids = 1 si possédé, 2 si non possédé
  - en cas d’égalité → le jeu possédé passe avant
- Des colonnes remplies manuellement :
  - plateforme, genre, style
  - metascore
  - durée HowLongToBeat
  - notes personnelles

Tu veux remplacer ce fichier Excel par une **application légère**, **portable**, **offline**, sans login, fonctionnant sur **Windows / macOS / Linux**, avec une **UI simple** incluant du **drag & drop**.

L’application doit pouvoir faire des **appels API externes** (Metacritic, HLTB (How Long To Beat), IGDB…).

---

## 2. 🧱 Stack technique recommandée (2026)
Après analyse de ton besoin réel (et non des tendances), la stack la plus adaptée est :

### **Tauri + SvelteKit + SQLite**

Elle répond parfaitement à :
- Portabilité
- Légèreté
- Offline-first
- Manipulation de listes
- Appels API
- Open source
- Maintenance simple

---

## 3. 🧩 Rôle de chaque technologie

### ### **SvelteKit — Frontend (UI + logique client)**
- Framework web moderne basé sur **Svelte**
- Gère :
  - Interface utilisateur
  - Composants
  - Drag & drop
  - Tri dynamique
  - Pages et navigation
- Langages :
  - **TypeScript**
  - Svelte
  - HTML / CSS
- Avantages :
  - Plus simple et plus performant que React
  - Idéal pour des interfaces interactives
  - Très léger

---

### **Tauri — Backend local + conteneur desktop**
- Transforme ton app web en **application desktop native**
- Gère :
  - Fenêtre native
  - Sécurité
  - Appels système
  - Appels backend via **Rust**
  - Compilation en `.exe`, `.app`, `.deb`, `.rpm`
- Langages :
  - **Rust** (backend)
  - TypeScript (pour appeler Rust)
- Avantages :
  - Ultra léger (5–15 Mo)
  - Open source
  - Très performant
  - Tu peux commencer sans écrire de Rust, puis optimiser plus tard

---

### **SQLite — Base de données locale**
- Stockage des données dans un fichier `.db`
- Parfait pour une app personnelle, offline
- Langages :
  - SQL
  - Accès via ORM TypeScript (Drizzle, Prisma)
  - Ou via Rust
- Avantages :
  - Ultra robuste
  - Zéro serveur
  - Open source

---

## 4. 🧠 Architecture globale

```
┌──────────────────────────────┐
│        SvelteKit (UI)        │
│  - Drag & drop               │
│  - Tri, filtres              │
│  - Pages, composants         │
└───────────────▲──────────────┘
                │
                │ appels JS → Rust
                │
┌───────────────┴──────────────┐
│         Tauri (Rust)          │
│  - API système                │
│  - App desktop                │
│  - Commands Rust              │
└───────────────▲──────────────┘
                │
                │ accès DB
                │
┌───────────────┴──────────────┐
│           SQLite              │
│  - Fichier .db local          │
└───────────────────────────────┘
```

## 4.1 🧱 Architecture logicielle

L’application suit une architecture inspirée de :

- Hexagonal Architecture (Ports & Adapters)
- Onion Architecture
- Clean Architecture

Mais dans une version volontairement simplifiée et pragmatique adaptée à un projet personnel desktop.

Objectifs :
- isoler la logique métier
- éviter le couplage à SQLite, Tauri ou aux APIs externes
- faciliter les tests
- permettre l’évolution progressive du projet
- garder une structure claire sans sur-ingénierie

---

### Principes

#### Le domaine métier est central
La logique de classement, de calcul des priorités et des règles métier doit vivre dans le domaine.

Le domaine :
- ne connaît pas SQLite
- ne connaît pas Tauri
- ne connaît pas Svelte
- ne connaît pas les APIs externes

---

#### Les couches techniques sont des adapters
Les accès :
- base de données
- APIs externes
- système de fichiers
- Tauri commands

sont considérés comme des adapters interchangeables.

---

#### La UI ne contient pas de logique métier
SvelteKit gère :
- affichage
- drag & drop
- filtres
- événements utilisateur
- état de l’interface

Mais :
- pas les calculs métier
- pas les règles de priorité
- pas les algorithmes de classement

---

### Structure logique

```text
presentation
    ↓
application
    ↓
domain
    ↑
infrastructure
```

---

### Rôle des couches

#### `domain/`
Contient :
- entités métier
- value objects
- logique de calcul
- règles métier
- ports/interfaces

Exemples :
- calcul du classement final
- règles de tri
- gestion des tie-breakers

---

#### `application/`
Contient les use cases.

Exemples :
- CalculateRankingUseCase
- ImportGamesUseCase
- SyncMetadataUseCase
- ReorderGamesUseCase

Cette couche orchestre :
- le domaine
- les repositories
- les APIs

---

#### `infrastructure/`
Contient les implémentations techniques :
- SQLite repositories
- clients API
- accès fichiers
- intégration Tauri

---

#### `presentation/`
Contient :
- composants Svelte
- stores
- pages
- drag & drop
- filtres UI

---

### Important

Le projet privilégie :
- la lisibilité
- la simplicité
- l’évolutivité progressive

et évite volontairement :
- sur-abstraction
- DDD complexe
- CQRS
- event sourcing
- architecture enterprise inutile

---

## 4.2 📁 Structure du projet

Structure cible du repository :

```text
src/
├── domain/
│   ├── entities/
│   ├── value-objects/
│   ├── services/
│   ├── ports/
│   └── types/
│
├── application/
│   ├── use-cases/
│   ├── dto/
│   └── services/
│
├── infrastructure/
│   ├── database/
│   │   ├── sqlite/
│   │   ├── migrations/
│   │   └── repositories/
│   │
│   ├── api/
│   │   ├── igdb/
│   │   ├── rawg/
│   │   └── hltb/
│   │
│   ├── tauri/
│   └── filesystem/
│
├── presentation/
│   ├── components/
│   ├── stores/
│   ├── pages/
│   ├── dnd/
│   ├── layouts/
│   └── styles/
│
├── shared/
│   ├── utils/
│   ├── constants/
│   └── types/
│
└── tests/
```

---

### Convention importante

Les dépendances doivent respecter cette direction :

```text
presentation → application → domain
infrastructure → domain/application
```

Le domaine ne doit jamais dépendre :
- de la UI
- de SQLite
- de Tauri
- d’un framework

---

### Convention de développement

- TypeScript strict activé
- Favoriser les fonctions pures
- Éviter les classes inutiles
- Tests unitaires sur la logique métier
- Les use cases représentent les actions utilisateur importantes
- Les composants UI restent les plus simples possibles

---


## 5. 🗄️ Modèle de données proposé

### Table `games`
| Colonne | Type | Description |
|--------|------|-------------|
| id | integer | identifiant |
| title | text | nom du jeu |
| owned | boolean | possédé ou non |
| manual_rank | integer | classement manuel |
| platform | text | console/PC |
| genre | text | genre |  <- Peut être à revoir car un jeu a souvent plusieurs genre (exemple simulation et gestion ou aventure et horreur) et il faudra pouvoir filtrer dessus individuellement.
| metascore | integer | note |
| hltb_main | integer | durée main story |
| hltb_completionist | integer | durée completionist |
| notes | text | notes perso |

### Calcul du classement final
```
final_rank = manual_rank * (owned ? 1 : 2)
```
La page qui affiche le classement propose une dropdown pour définir sur quoi afficher le classemeent (metascore, final rank, temps de jeu..)

---

## 6. 🎨 UX/UI recommandée

### Écran principal
- Colonne **Jeux possédés** (drag & drop)
- Colonne **Jeux non possédés** (drag & drop)
- Bouton **Calculer classement final** (ou calcul à la volée/ en temps réel à chaque modification de la liste? -> ds'abord bouton, ensuite selon perf on le déclenchera automatiquement)
- Bouton **Trier par…** (metascore, durée, final rank, )
- Sections de filtre : genre, plateforme, owned ou non...
- Vue **Classement final** combinée

### Bonus
- Recherche
- Filtres
- Import/export JSON ou SQLite

---

## 7. 🔌 APIs externes possibles
- **HowLongToBeat** (API non officielle)
- **IGDB** (clé Twitch)
- **RAWG** (gratuite)
- **Metacritic** (scraping léger ou API tierce)

Tauri permet ces appels sans backend distant.

---

## 8. 🧩 Résumé final
La stack idéale pour ton projet :

### **Tauri + SvelteKit + SQLite (Drizzle ORM)**

Elle est :
- légère  
- portable  
- open source  
- offline-first  
- simple à maintenir  
- parfaite pour remplacer ton Excel xlsm  

---

Si tu veux, je peux maintenant te générer :

- **Le schéma complet SQLite**
- **L’architecture des dossiers**
- **Un exemple de drag & drop Svelte**
- **Un exemple de command Rust**
- **Un squelette de projet complet**

Tu me dis ce que tu veux ajouter dans ton fichier Markdown.
