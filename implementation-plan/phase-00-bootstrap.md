# Phase 00 — Project Bootstrap

## Contexte

Dépôt Git vide initialisé avec documentation uniquement.
Cette phase initialise le projet Tauri + SvelteKit et configure tous les outils.

**Branche :** `phase/00-bootstrap`
**Dépend de :** aucune phase précédente

---

## Objectif

Disposer d'un projet qui démarre (`npm run tauri dev`), avec la structure de dossiers cible, TypeScript strict, les outils configurés, et un premier test vert.

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/architecture.md`
- `docs/development-guide.md`

---

## Livrables attendus

### 1. Projet Tauri + SvelteKit initialisé

```bash
npm create tauri-app@latest . -- --template sveltekit-ts --manager npm
```

Mode SPA (pas de SSR) — obligatoire pour Tauri.

Dans `svelte.config.js` :
```js
import adapter from '@sveltejs/adapter-static'
```

Dans `src-tauri/tauri.conf.json` :
```json
{
  "build": {
    "frontendDist": "../build"
  }
}
```

### 2. TypeScript strict

`tsconfig.json` :
```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true
  }
}
```

### 3. Dépendances installées

```bash
# ORM et base de données
npm install drizzle-orm better-sqlite3
npm install -D drizzle-kit @types/better-sqlite3

# Validation
npm install zod

# Tests
npm install -D vitest @vitest/ui

# UI
npm install -D tailwindcss @tailwindcss/vite

# Drag & drop
npm install sortablejs
npm install -D @types/sortablejs
```

### 4. Structure de dossiers créée (vide, avec `.gitkeep`)

```
src/
├── domain/
│   ├── entities/.gitkeep
│   ├── value-objects/.gitkeep
│   ├── services/.gitkeep
│   ├── ports/.gitkeep
│   └── types/.gitkeep
├── application/
│   ├── use-cases/.gitkeep
│   ├── dto/.gitkeep
│   └── services/.gitkeep
├── infrastructure/
│   ├── database/
│   │   ├── sqlite/.gitkeep
│   │   ├── migrations/.gitkeep
│   │   └── repositories/.gitkeep
│   ├── api/
│   │   ├── rawg/.gitkeep
│   │   ├── igdb/.gitkeep
│   │   └── hltb/.gitkeep
│   ├── tauri/.gitkeep
│   └── filesystem/.gitkeep
├── presentation/
│   ├── components/.gitkeep
│   ├── stores/.gitkeep
│   ├── pages/.gitkeep
│   ├── dnd/.gitkeep
│   └── styles/.gitkeep
├── shared/
│   ├── utils/.gitkeep
│   ├── constants/.gitkeep
│   └── types/.gitkeep
└── tests/
    ├── domain/.gitkeep
    ├── application/.gitkeep
    └── infrastructure/.gitkeep
data/
└── backups/.gitkeep
```

### 5. Vitest configuré

`vitest.config.ts` :
```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/tests/**/*.spec.ts', 'src/**/*.spec.ts'],
    environment: 'node',
  },
})
```

`package.json` scripts :
```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:ui": "vitest --ui",
    "typecheck": "tsc --noEmit"
  }
}
```

### 6. Tailwind configuré

Intégration via `@tailwindcss/vite` (Tailwind v4).

### 7. `.gitignore` à jour

S'assurer que `data/backups/*.json` n'est PAS ignoré (les backups doivent pouvoir être commités si voulu, ou au choix de l'utilisateur).

---

## Critères d'acceptation

- [ ] `npm run tauri dev` démarre sans erreur
- [ ] `npm run typecheck` passe sans erreur
- [ ] `npm run test` passe (au moins un test trivial type `expect(true).toBe(true)`)
- [ ] Structure de dossiers conforme à la cible
- [ ] TypeScript strict activé
- [ ] Aucune logique métier dans cette phase

---

## Ce qui n'est PAS dans cette phase

- Aucune entité domaine
- Aucun schéma SQLite
- Aucune UI au-delà du boilerplate
- Aucune règle métier
