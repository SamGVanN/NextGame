# NextGame AI Agent Instructions

> **Central hub pour tous les agents IA**
> Copilot, Claude, Cursor, Vibe, etc. doivent tous référence ces fichiers.

---

## 🚨 NOUVELLE STRUCTURE (2026-10-07) ⚠️

**La documentation a été réorganisée en 3 piliers clairs :**

```
.ia/                          # ⬅️ GARDÉ : Instructions spécifiques aux agents IA
├── README.md                 # Ce fichier (instructions agent)
├── agents.md                 # Instructions détaillées par agent
└── [autres fichiers existants]

docs/                        # ⬅️ NOUVELLE STRUCTURE DOCUMENTATION
├── REFERENCE/               # 📚 Documentation de référence (lecture obligatoire)
│   ├── README.md            # Hub de la section
│   ├── project.md           # Manifest du projet, philosophie
│   ├── architecture.md      # Structure des couches, dépendances
│   ├── ranking-rules.md     # ⭐ LE COEUR - Algorithme de ranking
│   ├── domain-model.md      # Entités, value objects, schéma
│   ├── coding-standards.md   # Conventions TypeScript
│   └── git.md               # Workflow Git, conventions
│
├── PRD/                     # 📋 Product Requirements Documents (NOUVEAU)
│   ├── README.md            # Hub des PRD
│   ├── phase-00-bootstrap/
│   │   └── PRD.md           # PRD pour Phase 00
│   ├── phase-01-domain/
│   │   └── PRD.md           # PRD pour Phase 01
│   ├── phase-02-persistence/
│   │   └── PRD.md           # PRD pour Phase 02
│   ├── phase-03-use-cases/
│   │   └── PRD.md           # PRD pour Phase 03
│   ├── phase-04-backup/
│   │   └── PRD.md           # PRD pour Phase 04
│   ├── phase-05-api-providers/
│   │   └── PRD.md           # PRD pour Phase 05
│   ├── phase-06-ui-foundation/
│   │   └── PRD.md           # PRD pour Phase 06
│   ├── phase-07-ui-main-views/
│   │   └── PRD.md           # PRD pour Phase 07
│   └── phase-08-ui-settings/
│       └── PRD.md           # PRD pour Phase 08
│
└── DEVELOPMENT/             # 🛠️ Guides pratiques
    ├── README.md            # Hub de la section
    ├── development.md       # Workflow de développement
    ├── testing.md           # Stratégie de tests
    ├── data-safety.md       # Sécurité des données
    ├── quick-reference.md    # Aide-mémoire, commandes
    ├── api-providers.md     # Intégrations API
    └── data-backup.md        # Stratégie de backup

implementation-plan/         # 📝 Briefs techniques (INCHANGÉ)
├── index.md                 # Vue d'ensemble des phases
├── phase-00-bootstrap.md
├── phase-01-domain.md
└── ...
```

---

## 📌 LIENS RAPIDES (Nouvelle Structure)

### Pour les Agents IA
- **[Ce fichier](./README.md)** — Instructions spécifiques aux agents
- **[agents.md](./agents.md)** — Guide complet pour les agents (règles, checklist)

### Documentation Obligatoire (À LIRE EN PREMIER)
1. **[docs/REFERENCE/project.md](../docs/REFERENCE/project.md)** — Pourquoi ce projet existe (5 min)
2. **[docs/REFERENCE/architecture.md](../docs/REFERENCE/architecture.md)** — Structure du projet (5 min)
3. **[docs/REFERENCE/ranking-rules.md](../docs/REFERENCE/ranking-rules.md)** — **LE COEUR** (5 min)

### Spécifications Produit (PRD)
- **[docs/PRD/README.md](../docs/PRD/README.md)** — Tableau de toutes les phases
- Chaque phase a son dossier avec un **PRD.md** détaillé

### Briefs Techniques
- **[implementation-plan/index.md](../implementation-plan/index.md)** — Vue d'ensemble des phases
- Chaque phase a son fichier **phase-XX-*.md** avec les détails d'implémentation

---

## 🎯 QUOI LIRE EN FONCTION DE VOTRE BESOIN

| Besoin | Fichiers à lire | Temps estimé |
|--------|-----------------|---------------|
| **Comprendre le projet** | project.md, architecture.md, ranking-rules.md | 15 min |
| **Démarrer une phase** | PRD de la phase + brief technique | 20 min |
| **Coder dans domain/** | architecture.md, ranking-rules.md, domain-model.md, coding-standards.md | 25 min |
| **Coder dans infrastructure/** | architecture.md, api-providers.md, data-backup.md | 20 min |
| **Coder dans application/** | architecture.md, ranking-rules.md, development.md | 15 min |
| **Coder dans presentation/** | architecture.md, quick-reference.md, development.md | 15 min |
| **Écrire des tests** | testing.md, ranking-rules.md | 15 min |
| **Gérer des données** | data-safety.md, data-backup.md | 10 min |
| **Configurer Git** | git.md | 5 min |

---

## 🚀 WORKFLOW POUR LES AGENTS

### 1. Avant de Commencer TOUT Travail

```
✅ Lire .ia/agents.md (ce dossier)
✅ Lire docs/REFERENCE/project.md
✅ Lire docs/REFERENCE/architecture.md
✅ Lire docs/REFERENCE/ranking-rules.md
✅ Lire le PRD de la phase actuelle (docs/PRD/phase-XX-*/PRD.md)
✅ Lire le brief technique (implementation-plan/phase-XX-*.md)
```

### 2. Pendant le Travail

```
✅ Respecter les conventions (docs/REFERENCE/coding-standards.md)
✅ Ne JAMAIS briser les règles d'architecture
✅ Ne JAMAIS mettre de logique métier dans presentation/
✅ Ne JAMAIS mettre de dépendances dans domain/
✅ Tester le ranking à 100% (docs/PRD/phase-01-domain/PRD.md)
```

### 3. Avant de Commiter

```
✅ Exécuter npm run typecheck (doit passer)
✅ Exécuter npm run test (doit passer)
✅ Vérifier qu'aucune règle n'a été brisée
✅ Message de commit suit les conventions (docs/REFERENCE/git.md)
```

---

## 📊 RÉFÉRENCE RAPIDE

### Règles Absolues (À GRAVER)

1. **`domain/` a ZERO dépendances** — Pas de SQLite, Svelte, Tauri, fetch
2. **Le ranking est le cœur** — `finalScore = manualRank * (owned ? 1 : 2)`
3. **Layers matter** — domain → application → presentation ← infrastructure
4. **Tester le ranking** — 100% de couverture obligatoire
5. **Follow the phases** — Ne JAMAIS sauter une phase

### Structure des Dossiers

```
src/
├── domain/                    # Phase 01 - Couche métier pure
│   ├── entities/             # Game.ts
│   ├── value-objects/        # ManualRank.ts, Metascore.ts
│   ├── services/             # ranking.service.ts
│   ├── ports/                # GameRepository.ts, GameMetadataProvider.ts
│   └── types/                # RankedGame.ts, GameList.ts
│
├── application/               # Phase 03 - Orchestration
│   ├── use-cases/            # AddGameUseCase.ts, CalculateRankingUseCase.ts
│   └── dto/                  # AddGameDTO.ts, UpdateGameDTO.ts
│
├── infrastructure/            # Phases 02, 04, 05 - Implémentations concrètes
│   ├── database/             # SQLite, Drizzle, repositories
│   ├── api/                 # RAWG, IGDB, HLTB providers
│   ├── tauri/               # Commandes Tauri, IPC
│   └── filesystem/           # Backup, export/import
│
└── presentation/              # Phases 06, 07, 08 - Interface utilisateur
    ├── components/           # Button.svelte, GameCard.svelte
    ├── stores/               # games.store.ts, ranking.store.ts
    ├── pages/                # +page.svelte
    └── styles/               # globals.css, tokens.css
```

### Commandes Essentielles

```bash
# Démarrage
npm install
npm run tauri dev

# Vérification (OBIGATOIRE avant commit)
npm run typecheck    # Vérification TypeScript
npm run test         # Exécution des tests

# Développement
npm run test:watch   # Mode watch pour les tests
npm run test:ui      # Vitest UI

# Build
npm run build        # Build SvelteKit
npm run tauri build  # Build complet (production)
```

---

## 🔗 Liens Externes

- [Tauri Documentation](https://tauri.app/v2/start/)
- [SvelteKit Documentation](https://kit.svelte.dev/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Vitest Documentation](https://vitest.dev/)

---

## 📅 Changelog

| Date | Changement | Auteur |
|------|------------|--------|
| 2026-10-07 | Réorganisation documentation en 3 piliers (REFERENCE, PRD, DEVELOPMENT) | AI Agent |
| 2026-10-07 | Ajout des PRD pour toutes les phases (00-08) | AI Agent |
| [Date initiale] | Création initiale de .ia/ | Humain |

---

## 💡 Conseils pour les Agents IA

1. **Toujours vérifier les PRD** avant de commencer une phase
2. **Ne JAMAIS deviner** — Si quelque chose n'est pas clair, demander
3. **Suivre l'ordre des phases** — Ne pas sauter, même si ça semble simple
4. **Tester, tester, tester** — Surtout le ranking (Phase 01)
5. **Respecter les conventions** — C'est ce qui rend le code maintenable

---

*Dernière mise à jour: 2026-10-07*  
*Version: 2.0 (Nouvelle structure)*
