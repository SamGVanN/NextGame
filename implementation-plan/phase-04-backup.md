# Phase 04 — Backup & Export

## Contexte

Les use cases sont opérationnels (Phase 03 mergée).
Cette phase implémente la stratégie de sauvegarde : snapshots JSON automatiques, export et import.

**Branche :** `phase/04-backup`
**Dépend de :** Phase 03 mergée sur `main`

---

## Objectif

Protéger les données de l'utilisateur dès maintenant. Implémenter le `BackupService` (port défini en Phase 01) et les use cases associés.

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/data-backup.md`

---

## Livrables attendus

### Schéma de validation Zod

```
src/shared/schemas/backup.schema.ts
```

```ts
import { z } from 'zod'

export const GameSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1),
  owned: z.boolean(),
  manualRank: z.number().int().min(1),
  platform: z.string(),
  genres: z.array(z.string()),
  metascore: z.number().int().min(0).max(100).nullable(),
  hltbMain: z.number().int().min(0).nullable(),
  hltbCompletionist: z.number().int().min(0).nullable(),
  notes: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const BackupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  games: z.array(GameSchema),
})

export type BackupData = z.infer<typeof BackupSchema>
```

### `src/infrastructure/filesystem/FilesystemBackupService.ts`

Implémente `BackupService` (port défini en Phase 01) :

```ts
export class FilesystemBackupService implements BackupService {
  constructor(private readonly backupDir: string) {}

  async export(games: Game[]): Promise<string> {
    // 1. Construire le BackupData
    // 2. Nommer le fichier : snapshot_YYYY-MM-DDTHH-mm-ss.json
    // 3. Écrire dans backupDir
    // 4. Appeler pruneOldBackups() — garder les 30 derniers
    // 5. Retourner le path du fichier créé
  }

  async import(filePath: string): Promise<Game[]> {
    // 1. Lire le fichier JSON
    // 2. Parser et valider avec BackupSchema (Zod)
    // 3. Mapper BackupData.games → Game[]
    // 4. Retourner les jeux (sans les insérer — c'est le use case qui le fait)
  }

  async listBackups(): Promise<BackupFile[]> {
    // Lister les fichiers snapshot_*.json dans backupDir
    // Parser le gameCount depuis chaque fichier
    // Trier par date décroissante
  }

  private async pruneOldBackups(): Promise<void> {
    // Garder les 30 derniers fichiers, supprimer les plus anciens
  }
}
```

> En environnement Tauri, utiliser les APIs Tauri filesystem (`@tauri-apps/plugin-fs`).
> En environnement test (Node), utiliser `fs/promises`.
> Abstraire cette différence avec une interface `FileSystemAdapter` si nécessaire.

### `src/application/use-cases/ExportGamesUseCase.ts`

```ts
export class ExportGamesUseCase {
  constructor(
    private readonly gameRepository: GameRepository,
    private readonly backupService: BackupService
  ) {}

  async execute(): Promise<string> {
    const games = await this.gameRepository.findAll()
    return this.backupService.export(games)
  }
}
```

### `src/application/use-cases/ImportGamesUseCase.ts`

```ts
export class ImportGamesUseCase {
  constructor(
    private readonly gameRepository: GameRepository,
    private readonly backupService: BackupService
  ) {}

  async execute(filePath: string): Promise<{ imported: number }> {
    // 1. Snapshot automatique AVANT tout changement
    const existingGames = await this.gameRepository.findAll()
    await this.backupService.export(existingGames)

    // 2. Parser et valider le fichier importé
    const games = await this.backupService.import(filePath)

    // 3. Remplacer les données
    await this.gameRepository.deleteAll()
    await this.gameRepository.saveAll(games)

    return { imported: games.length }
  }
}
```

### `src/application/use-cases/ListBackupsUseCase.ts`

Retourne la liste des backups disponibles.

### `src/application/use-cases/RestoreBackupUseCase.ts`

Identique à `ImportGamesUseCase` mais depuis un fichier de backup existant.

---

## Format du fichier snapshot

```json
{
  "version": 1,
  "exportedAt": "2026-05-24T14:30:00.000Z",
  "games": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Elden Ring",
      "owned": true,
      "manualRank": 1,
      "platform": "PC",
      "genres": ["Action", "RPG"],
      "metascore": 96,
      "hltbMain": 3240,
      "hltbCompletionist": 10560,
      "notes": "Chef d'oeuvre",
      "createdAt": "2026-05-01T10:00:00.000Z",
      "updatedAt": "2026-05-24T12:00:00.000Z"
    }
  ]
}
```

---

## Tests attendus

### `src/tests/infrastructure/FilesystemBackupService.spec.ts`

Utiliser un répertoire temporaire (`os.tmpdir()`) :

| Cas | Comportement attendu |
|-----|---------------------|
| `export()` crée un fichier JSON valide | Fichier lisible et conforme au schéma |
| `import()` parse correctement | Retourne les bons `Game[]` |
| `import()` fichier invalide | Lance une `ValidationError` |
| `listBackups()` | Retourne les fichiers triés par date |
| Rotation : > 30 backups | Les plus anciens sont supprimés |

### `src/tests/application/ExportGamesUseCase.spec.ts`
### `src/tests/application/ImportGamesUseCase.spec.ts`

Utiliser des mocks pour `GameRepository` et `BackupService`.

| Cas ImportGamesUseCase | Comportement attendu |
|-----------------------|---------------------|
| Import valide | Snapshot créé avant, données remplacées |
| Import fichier invalide | Snapshot créé, erreur levée, données intactes |

---

## Critères d'acceptation

- [ ] `npm run test` passe (toutes les phases)
- [ ] `npm run typecheck` passe
- [ ] `ImportGamesUseCase` crée **toujours** un snapshot avant toute modification
- [ ] Import invalide (Zod fail) ne modifie pas les données existantes
- [ ] Rotation des backups à 30 fichiers maximum
- [ ] Le schéma Zod valide le format complet du JSON
- [ ] `data/backups/` présent dans le repo (avec `.gitkeep`)

---

## Ce qui n'est PAS dans cette phase

- Aucune UI (boutons export/import = Phase 08)
- Aucune API externe
- Aucune intégration Tauri command (viendra en Phase 06)
