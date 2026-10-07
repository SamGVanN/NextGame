# NextGame - Data Safety Rules

> **Protect user data at all costs.**
> This is a personal project, but data loss is unacceptable.

---

## Backup Strategy

### When to Create Backups

**Always create a JSON snapshot before:**

1. **SQLite migration** - Any schema change
2. **Bulk import** - Importing multiple games at once
3. **Major version upgrade** - Breaking changes to data structure
4. **Manual request** - User explicitly requests backup

### Backup Storage

- **Location**: `data/backups/`
- **Format**: JSON files with timestamp
- **Naming**: `nextgame-backup-YYYYMMDD-HHMMSS.json`
- **Retention**: Keep last 30 snapshots (auto-rotate)

### Backup File Structure

```json
{
  "version": "1.0",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "games": [
    {
      "id": "uuid",
      "title": "Game Title",
      "owned": true,
      "manualRank": 1,
      "platform": "PC",
      "genres": ["Adventure"],
      "metascore": 90,
      "hltbMain": 40,
      "hltbCompletionist": 100,
      "notes": "",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "metadata": {
    "appVersion": "1.0.0",
    "totalGames": 10,
    "ownedCount": 5,
    "unownedCount": 5
  }
}
```

---

## Git and Backups

### .gitignore Rules

```gitignore
# Backups are NOT ignored by default
# Users can choose to commit their backups or not

# To ignore all backups:
# data/backups/*.json

# To ignore specific backups:
# data/backups/nextgame-backup-*.json
```

**Note**: The `.gitignore` file must NOT ignore `data/backups/*.json` by default. This is a user choice.

### Why Not Ignore by Default?

- Users may want to commit their backups for version control
- Backups are small (JSON files)
- Users can add their own ignore rules if they prefer
- Better to be explicit about excluding than including

---

## Validation Rules

### Always Validate External Data

All data from external sources MUST be validated before use:

1. **JSON imports** - Validate with Zod before database operations
2. **API responses** - Validate with Zod before processing
3. **User input** - Validate before saving
4. **Configuration files** - Validate on load

### Validation Strategy

Use **Zod** for all runtime validation:

```typescript
// domain/entities/Game.ts or shared validation file
import { z } from 'zod'

export const GameSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  owned: z.boolean(),
  manualRank: z.number().int().min(1),
  platform: z.string().min(1).max(100),
  genres: z.array(z.string().min(1).max(50)),
  metascore: z.number().int().min(0).max(100).nullable(),
  hltbMain: z.number().int().min(0).nullable(),
  hltbCompletionist: z.number().int().min(0).nullable(),
  notes: z.string().max(5000),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export type Game = z.infer<typeof GameSchema>

// Validate at runtime
export function validateGame(data: unknown): Game {
  return GameSchema.parse(data)
}

// Or with safe parsing
export function safeParseGame(data: unknown): { success: boolean, data?: Game, error?: z.ZodError } {
  return GameSchema.safeParse(data)
}
```

### API Response Validation

```typescript
// infrastructure/api/rawg/RAWGProvider.ts
import { z } from 'zod'

const RAWGGameSchema = z.object({
  id: z.number(),
  name: z.string(),
  metacritic: z.number().nullable(),
  // ... other fields
})

type RAWGGame = z.infer<typeof RAWGGameSchema>

async search(title: string): Promise<GameMetadata[]> {
  const response = await fetch(`https://api.rawg.io/api/games?search=${title}`)
  const data = await response.json()
  
  // Validate all results
  return data.results
    .map((game: unknown) => RAWGGameSchema.safeParse(game))
    .filter((result): result is { success: true, data: RAWGGame } => result.success)
    .map(result => convertToGameMetadata(result.data))
}
```

### Import Validation

```typescript
// infrastructure/filesystem/importer.ts
import { z } from 'zod'
import { GameSchema } from '../../domain/entities/Game'

interface ImportData {
  version: string
  timestamp: string
  games: unknown[]
}

const ImportSchema = z.object({
  version: z.string(),
  timestamp: z.string().datetime(),
  games: z.array(GameSchema),
})

export async function importFromJSON(filePath: string): Promise<Game[]> {
  const content = await readFile(filePath, 'utf-8')
  const data = JSON.parse(content)
  
  // Validate the entire import
  const result = ImportSchema.safeParse(data)
  
  if (!result.success) {
    throw new Error(`Invalid import file: ${result.error.message}`)
  }
  
  // Create backup before import
  await backupService.createBackup()
  
  return result.data.games
}
```

---

## File System Operations

### Directory Structure

```
NextGame/
├── data/
│   ├── backups/               # JSON snapshots
│   │   ├── nextgame-backup-20240115-103000.json
│   │   └── nextgame-backup-20240116-140000.json
│   └── nextgame.db            # SQLite database
└── src/
    └── ...
```

### Creating Backups

```typescript
// infrastructure/filesystem/backup.service.ts
import { writeFile } from 'fs/promises'
import { join } from 'path'

export class BackupService {
  private readonly backupDir = join(__dirname, '../../../data/backups')
  private readonly maxBackups = 30

  async createBackup(games: Game[]): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const filename = `nextgame-backup-${timestamp}.json`
    const filepath = join(this.backupDir, filename)
    
    // Ensure directory exists
    await mkdir(this.backupDir, { recursive: true })
    
    // Write backup
    const backup = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      games,
      metadata: this.calculateMetadata(games),
    }
    
    await writeFile(filepath, JSON.stringify(backup, null, 2))
    
    // Rotate old backups
    await this.rotateBackups()
    
    return filepath
  }

  private async rotateBackups(): Promise<void> {
    const files = await readdir(this.backupDir)
      .then(files => files.filter(f => f.startsWith('nextgame-backup-')))
      .then(files => files.sort().reverse())
    
    if (files.length > this.maxBackups) {
      const toDelete = files.slice(this.maxBackups)
      for (const file of toDelete) {
        await unlink(join(this.backupDir, file))
      }
    }
  }
}
```

---

## Data Migration

### Migration Strategy

When changing the data structure:

1. **Create a backup** of all existing data
2. **Write a migration script** that:
   - Reads old data
   - Transforms it to new format
   - Validates the result
   - Writes new data
3. **Test the migration** on a copy of production data
4. **Apply to production**
5. **Verify** the migration was successful

### Example Migration

```typescript
// migrations/001_add_hltb_fields.ts
import { Database } from '../infrastructure/database/sqlite'
import { GameSchema } from '../domain/entities/Game'

export async function migrate(db: Database): Promise<void> {
  // Get all games
  const games = await db.select().from(gamesTable)
  
  // Create backup
  await backupService.createBackup(games as Game[])
  
  // Update each game with new fields
  for (const game of games) {
    const hltbData = await hltbService.getByTitle(game.title)
    
    await db.update(gamesTable)
      .set({
        hltbMain: hltbData?.mainStoryline,
        hltbCompletionist: hltbData?.completionist,
      })
      .where(eq(gamesTable.id, game.id))
  }
  
  // Validate all games still match schema
  const updatedGames = await db.select().from(gamesTable)
  for (const game of updatedGames) {
    GameSchema.parse(game)
  }
}
```

---

## Error Recovery

### SQLite Corruption

If the SQLite database becomes corrupted:

1. **Restore from backup** - Use the most recent JSON backup
2. **Recreate database** - If no backup exists
3. **Notify user** - Show clear error message

### Recovery Procedure

```typescript
// infrastructure/database/sqlite/index.ts
import { Database } from 'better-sqlite3'
import { BackupService } from '../../filesystem/backup.service'

export class SQLiteDatabase {
  private db?: Database
  private backupService = new BackupService()

  connect(path: string): Database {
    try {
      this.db = new Database(path)
      return this.db
    } catch (error) {
      // Try to recover from backup
      console.error('Database connection failed:', error)
      
      if (error.code === 'SQLITE_CORRUPT') {
        return this.recoverFromBackup(path)
      }
      
      throw error
    }
  }

  private async recoverFromBackup(dbPath: string): Promise<Database> {
    console.warn('Attempting database recovery from backup...')
    
    // Find most recent backup
    const backup = await this.backupService.getLatestBackup()
    
    if (!backup) {
      throw new Error('No backup found for recovery')
    }
    
    // Restore from backup
    await this.backupService.restoreBackup(backup, dbPath)
    
    // Reconnect
    return this.connect(dbPath)
  }
}
```

---

## Security Considerations

### File Permissions

- SQLite database: Read/write for the application only
- Backup files: Read/write for the application only
- No world-writable files

### Data Encryption

- **Not required** for this project (personal use, offline)
- **Optional**: Could add encryption for sensitive notes
- **Future**: Consider if adding cloud sync

### No Telemetry

- **No analytics** - This is a personal, offline-first app
- **No tracking** - No user data is collected or sent anywhere
- **No accounts** - Everything is local to the user's machine

---

## Summary

| Rule | Description |
|------|-------------|
| Always backup before migration | Protect against data loss |
| Validate all external data | Prevent invalid data in database |
| Keep backups in data/backups/ | Standard location |
| Keep last 30 backups | Balance between safety and disk space |
| .gitignore is user choice | Users can choose to commit backups |
| Use Zod for validation | Type-safe runtime validation |

**REMEMBER**: Data loss is unacceptable. Always prioritize data safety.

---

*See [development.md](./development.md) for the development workflow*
*See [testing.md](./testing.md) for testing data validation*
