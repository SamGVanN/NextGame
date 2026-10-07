# Backup & Export — NextGame

> Corruption SQLite et migrations cassées arrivent. Les snapshots protègent les données dès le début.

---

## Stratégie de backup

### Snapshots automatiques

Un snapshot JSON est créé automatiquement :
- Avant chaque **migration de schéma**
- Avant chaque **import** (remplacement des données)
- Sur demande via l'UI (bouton "Sauvegarder")

### Localisation

```
data/
└── backups/
    ├── snapshot_2026-05-24T14-30-00.json
    ├── snapshot_2026-05-24T08-00-00.json
    └── ...
```

Le dossier `data/backups/` est géré par Tauri via le filesystem adapter.

---

## Format du snapshot JSON

```json
{
  "version": 1,
  "exportedAt": "2026-05-24T14:30:00.000Z",
  "games": [
    {
      "id": "uuid-v4",
      "title": "Elden Ring",
      "owned": true,
      "manualRank": 1,
      "platform": "PC",
      "genres": ["Action", "RPG"],
      "metascore": 96,
      "hltbMain": 3240,
      "hltbCompletionist": 10560,
      "notes": "À faire en premier",
      "createdAt": "2026-05-01T10:00:00.000Z",
      "updatedAt": "2026-05-24T12:00:00.000Z"
    }
  ]
}
```

> `version` permet de gérer les migrations de format JSON à l'avenir.

---

## Port : `BackupService`

```ts
// domain/ports/BackupService.ts

interface BackupService {
  export(): Promise<string>                   // Retourne le path du fichier créé
  import(filePath: string): Promise<void>     // Remplace les données (avec snapshot préalable)
  listBackups(): Promise<BackupFile[]>
  restore(backupPath: string): Promise<void>
}

interface BackupFile {
  path: string
  createdAt: Date
  gameCount: number
}
```

---

## Use cases associés

```ts
// application/use-cases/ExportGamesUseCase.ts
class ExportGamesUseCase {
  constructor(
    private readonly gameRepository: GameRepository,
    private readonly backupService: BackupService
  ) {}

  async execute(): Promise<string> {
    const games = await this.gameRepository.findAll()
    return this.backupService.export(games)
  }
}

// application/use-cases/ImportGamesUseCase.ts
class ImportGamesUseCase {
  async execute(filePath: string): Promise<void> {
    // 1. Snapshot automatique avant import
    await this.backupService.export()
    // 2. Validation Zod du fichier importé
    // 3. Remplacement des données
  }
}
```

---

## Validation à l'import

Chaque fichier importé est validé avec **Zod** avant insertion :

```ts
// shared/schemas/backup.schema.ts
import { z } from 'zod'

const GameSchema = z.object({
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

const BackupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  games: z.array(GameSchema),
})
```

---

## Rétention des snapshots

- Garder les **30 derniers snapshots** (rotation automatique)
- Snapshots nommés par timestamp ISO (tri alphabétique = tri chronologique)
- Taille estimée : ~50 Ko pour 500 jeux

---

## UI — Fonctionnalités export/import

| Action | Déclencheur |
|--------|-------------|
| Export JSON | Bouton "Exporter" dans les paramètres |
| Import JSON | Bouton "Importer" + dialog fichier |
| Snapshot manuel | Bouton "Sauvegarder maintenant" |
| Voir les backups | Liste dans les paramètres |
| Restaurer | Sélection d'un backup + confirmation |
