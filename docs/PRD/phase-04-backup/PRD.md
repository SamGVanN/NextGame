# PRD — Phase 04 : Backup & Export

## 📌 Résumé

Implémenter le système de **sauvegarde et export** pour protéger les données de l'utilisateur. Créer les use cases, le service de backup, et le schéma de validation pour les snapshots JSON. Cette phase garantit que les données ne sont jamais perdues, même en cas d'erreur de migration ou de corruption de base de données.

---

## 🎯 Contexte

**Problème** : Les données de l'utilisateur (sa liste de jeux) sont précieuses. Sans système de backup, une migration SQLite ratée, une corruption de fichier, ou une suppression accidentelle pourrait entraîner une perte de données **irréversible**.

**Phases précédentes** :
- Phase 01 : Définition des entités et ports (dont `BackupService`)
- Phase 02 : Persistance SQLite
- Phase 03 : Use cases de base

**Objectif** : Créer un système de **snapshots JSON automatiques** avec :
- Export manuel/automatique
- Import avec validation stricte
- Rotation des backups (garder les 30 derniers)
- **Sécurité** : Toujours créer un snapshot avant toute opération destructrice

**Règle absolue** : **Toute opération qui modifie les données doit d'abord créer un backup.**

---

## ✅ In Scope

### Schéma de Validation Zod
- [ ] `src/shared/schemas/backup.schema.ts` — Validation des snapshots
  ```typescript
  import { z } from 'zod';
  
  export const GameSchema = z.object({
    id: z.string().uuid(),
    title: z.string().min(1),
    owned: z.boolean(),
    manualRank: z.number().int().min(1),
    platform: z.string().optional(),
    genres: z.array(z.string()).optional(),
    metascore: z.number().int().min(0).max(100).nullable().optional(),
    hltbMain: z.number().int().min(0).nullable().optional(),
    hltbCompletionist: z.number().int().min(0).nullable().optional(),
    notes: z.string().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  });
  
  export const BackupSchema = z.object({
    version: z.literal(1),
    exportedAt: z.string().datetime(),
    games: z.array(GameSchema),
  });
  
  export type BackupData = z.infer<typeof BackupSchema>;
  ```

### Service de Backup (Infrastructure)
- [ ] `src/infrastructure/filesystem/FilesystemBackupService.ts`
  - Implémente `BackupService` (port depuis domain/ports/)
  - Méthodes :
    - `export(games: Game[]): Promise<string>` → Crée un snapshot et retourne le path
    - `import(filePath: string): Promise<Game[]>` → Parse et valide un fichier de backup
    - `listBackups(): Promise<BackupFile[]>` → Liste les backups disponibles
    - `pruneOldBackups(): Promise<void>` → Garde les 30 derniers, supprime les anciens

- [ ] Interface `BackupFile` pour listBackups()
  ```typescript
  export interface BackupFile {
    path: string;
    fileName: string;
    exportedAt: Date;
    gameCount: number;
    size: number; // en octets
  }
  ```

### Use Cases
- [ ] `src/application/use-cases/ExportGamesUseCase.ts`
  - Récupère tous les jeux via `GameRepository.findAll()`
  - Appelle `backupService.export(games)`
  - Retourne le path du fichier créé

- [ ] `src/application/use-cases/ImportGamesUseCase.ts`
  **⚠️ CRITIQUE : Toujours créer un backup AVANT l'import**
  ```typescript
  async execute(filePath: string): Promise<{ imported: number }> {
    // 1. Snapshot automatique AVANT tout changement
    const existingGames = await this.gameRepository.findAll();
    await this.backupService.export(existingGames);
    
    // 2. Parser et valider le fichier importé
    const games = await this.backupService.import(filePath);
    
    // 3. Remplacer les données
    await this.gameRepository.deleteAll();
    await this.gameRepository.saveAll(games);
    
    return { imported: games.length };
  }
  ```

- [ ] `src/application/use-cases/ListBackupsUseCase.ts`
  - Appelle `backupService.listBackups()`
  - Retourne `BackupFile[]` trié par date décroissante

- [ ] `src/application/use-cases/RestoreBackupUseCase.ts`
  - **⚠️ CRITIQUE : Toujours créer un backup AVANT la restauration**
  - Même logique que ImportGamesUseCase mais avec un fichier de backup existant

### Configuration Tauri Filesystem
- [ ] `src/infrastructure/filesystem/tauriFilesystemAdapter.ts`
  - Abstraction pour accéder au filesystem Tauri
  - Méthodes : readFile, writeFile, listFiles, deleteFile
  - En test (Node), utilise `fs/promises`

- [ ] `src/infrastructure/filesystem/index.ts` — Export centralisé

### Dossier de Stockage
- [ ] `data/backups/` — Dossier pour stocker les snapshots
  - Créé automatiquement si inexistant
  - `.gitkeep` pour versionner le dossier vide
  - **NOT in .gitignore** (l'utilisateur peut choisir de commit ses backups)

### Nommage des Fichiers
- [ ] Format : `snapshot_YYYY-MM-DDTHH-mm-ss.json`
  - Exemple : `snapshot_2026-10-07T14-30-45.json`
  - Horodatage en UTC

---

## ❌ Out of Scope

- [ ] Aucune UI pour l'export/import (sera dans Phase 08)
- [ ] Aucune API externe
- [ ] Aucune compression des backups
- [ ] Aucune encryption des backups
- [ ] Aucune synchronisation cloud
- [ ] Aucune gestion des erreurs de migration (évolution future)

---

## 👥 Personas / Users

| Persona | Besoin | Impact |
|---------|--------|--------|
| **Utilisateur Final** | Ne jamais perdre ses données, même en cas d'erreur | **CRITICAL** |
| **Utilisateur Final** | Pouvoir exporter ses données pour migration vers un autre appareil | High |
| **Utilisateur Final** | Pouvoir restaurer une version précédente | High |
| **Développeur** | Avoir un système de backup fiable pour les tests | High |

---

## 🔄 User Flows

*Aucun flow utilisateur direct pour cette phase (l'UI sera dans Phase 08).*

**Flow Technique** :
```
1. Avant toute opération destructrice (import, migration)
2. System appelle ExportGamesUseCase
3. Snapshot est créé dans data/backups/
4. Opération destructrice peut continuer
5. Si l'opération échoue, les données originales sont toujours disponibles
```

---

## 🏗️ Data Model

### Type `BackupData`
```typescript
interface BackupData {
  version: 1; // Version du schéma (pour migration future)
  exportedAt: string; // ISO 8601 datetime
  games: Game[]; // Tous les jeux au moment de l'export
}
```

### Type `BackupFile`
```typescript
interface BackupFile {
  path: string; // Chemin absolu
  fileName: string; // Nom du fichier
  exportedAt: Date; // Date de création
  gameCount: number; // Nombre de jeux dans le backup
  size: number; // Taille en octets
}
```

---

## 🔌 Intégrations Externes

| Librairie | Usage | Version |
|-----------|-------|---------|
| `@tauri-apps/plugin-fs` | Accès au filesystem depuis Tauri | Latest |
| `@tauri-apps/api/path` | Obtenir appDataDir | Latest |
| `zod` | Validation des snapshots | Latest |

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] `export()` crée un fichier JSON valide dans `data/backups/`
- [ ] `import()` parse et valide correctement un fichier de backup
- [ ] `import()` retourne les jeux sous forme d'entités `Game[]`
- [ ] `listBackups()` retourne tous les fichiers de backup triés par date (le plus récent en premier)
- [ ] Rotation : Seuls les 30 backups les plus récents sont conservés

### Sécurité des Données
- [ ] **100% GARANTI** : `ImportGamesUseCase` crée **toujours** un snapshot AVANT de supprimer les données existantes
- [ ] **100% GARANTI** : Si `import()` échoue après `deleteAll()`, les données sont **déjà sauvegardées** dans le nouveau snapshot
- [ ] Import d'un fichier invalide (Zod fail) **ne modifie PAS** les données existantes
- [ ] Import d'un fichier corrompu ne crash pas l'application

### Tests
- [ ] `src/tests/infrastructure/FilesystemBackupService.spec.ts`
  - Utiliser un répertoire temporaire (`os.tmpdir()`)
  - Tests :
    - `export()` crée un fichier JSON valide
    - `import()` parse correctement un backup valide
    - `import()` lance `ValidationError` pour un backup invalide
    - `listBackups()` retourne les fichiers triés par date
    - Rotation : > 30 backups → les plus anciens sont supprimés

- [ ] `src/tests/application/ExportGamesUseCase.spec.ts`
- [ ] `src/tests/application/ImportGamesUseCase.spec.ts`
  - **Vérifier que** :
    - Un snapshot est créé avant toute modification
    - Les données ne sont pas modifiées si l'import échoue

### Format JSON
- [ ] Le fichier snapshot est valide JSON
- [ ] Le fichier snapshot passe la validation `BackupSchema` (Zod)
- [ ] Le champ `version` est présent et vaut `1`
- [ ] Le champ `exportedAt` est au format ISO 8601
- [ ] Les jeux sont sérialisés avec les bons types (Date → ISO string)

---

## ⚠️ Contraintes Techniques

- **Ne JAMAIS** modifier les données **sans créer un backup d'abord**
- **Ne JAMAIS** faire confiance à un fichier importé sans validation Zod
- **Ne JAMAIS** stocker les backups dans le repo par défaut (`.gitignore` optionnel)
- **Toujours** utiliser des chemins absolus pour les fichiers
- **Toujours** gérer les erreurs de filesystem (permissions, espace disque)
- **Versioning** : Le schéma de backup doit permettre des migrations futures (champ `version`)

---

## 📅 Planning & Dépendances

### Dépendances
- ✅ **Phase 00** (Bootstrap) — structure du projet
- ✅ **Phase 01** (Domain Layer) — entités et port `BackupService`
- ✅ **Phase 02** (Persistence Layer) — repository pour accéder aux jeux
- ✅ **Phase 03** (Application Use Cases) — use cases de base

### Bloque
- ✅ **Phase 08** (UI Settings) — a besoin des use cases d'export/import pour l'UI

### Parallélisation
- ✅ **Peut être parallélisée** avec :
  - Phase 05 (API Providers) — **aucune dépendance entre elles**
  - Phase 06 (UI Foundation) — **aucune dépendance entre elles**

⚠️ **Important** : Phase 04, 05, et 06 peuvent toutes être travaillées **en parallèle** après que Phase 03 soit mergée.

### Estimation
- **Complexité** : Moyenne (système de fichiers + validation)
- **Temps estimé** : 4-6 heures
- **Nombre de commits** : 6-8
- **Priorité des tests** : **CRITIQUE** (100% couverture, sécurité des données)

---

## 📚 Références

- `.ia/data-safety.md` — Règles de sécurité des données
- `.ia/architecture.md` — Structure des couches
- `docs/REFERENCE/domain-model.md` — Entité Game
- `docs/DEVELOPMENT/data-backup.md` — Stratégie de backup

---

## 🎯 Next Steps

Une fois cette phase complétée et mergée sur `main` :
- Continuer avec **Phase 08 : UI Settings** (pour ajouter l'UI d'export/import)
- **Peut aussi** : Commencer **Phase 08** dès que cette phase ET **Phase 06** sont terminées

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
