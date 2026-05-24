# Phase 05 — API Providers

## Contexte

Les use cases sont opérationnels (Phase 03 mergée).
Cette phase implémente les adapters pour les APIs externes de métadonnées gaming.

**Branche :** `phase/05-api-providers`
**Dépend de :** Phase 03 mergée sur `main`
**Parallélisable avec :** Phase 04 (Backup)

---

## Objectif

Implémenter les providers RAWG, IGDB et HLTB en tant qu'adapters du port `GameMetadataProvider`. Ajouter le use case `SyncMetadataUseCase`.

---

## Docs à lire avant de commencer

- `ANTIGRAVITY.md`
- `docs/api-providers.md`

---

## Règles absolues

- Toute API externe vit dans `src/infrastructure/api/`
- Chaque provider implémente l'interface du domaine
- Aucun appel `fetch` dans les use cases ou le domaine
- Valider toutes les réponses API avec Zod avant de les mapper

---

## Livrables attendus

### Config API

```
src/infrastructure/config/ApiConfig.ts
```

```ts
import { z } from 'zod'

export const ApiConfigSchema = z.object({
  rawgApiKey: z.string().optional(),
  igdbClientId: z.string().optional(),
  igdbAccessToken: z.string().optional(),
})

export type ApiConfig = z.infer<typeof ApiConfigSchema>
```

Stockée dans un fichier JSON dans `appDataDir` Tauri (pas dans le repo).

### `src/infrastructure/api/rawg/RAWGProvider.ts`

Implémente `GameMetadataProvider`.

Endpoints utilisés :
- `GET https://api.rawg.io/api/games?search={title}&key={apiKey}`

Mapping de la réponse :
```ts
// Schéma Zod pour la réponse RAWG
const RAWGGameSchema = z.object({
  id: z.number(),
  name: z.string(),
  metacritic: z.number().nullable(),
  released: z.string().nullable(),
  genres: z.array(z.object({ name: z.string() })),
  platforms: z.array(z.object({ platform: z.object({ name: z.string() }) })).nullable(),
  background_image: z.string().nullable(),
})
```

Gérer :
- Clé API absente → `ProviderUnavailableError`
- Réseau indisponible → `ProviderUnavailableError`
- Timeout 10 secondes

### `src/infrastructure/api/igdb/IGDBProvider.ts`

Implémente `GameMetadataProvider`.

Endpoint :
- `POST https://api.igdb.com/v4/games` (body = IGDB query language)

Headers requis :
```
Client-ID: {clientId}
Authorization: Bearer {accessToken}
```

Query de recherche :
```
fields name, genres.name, platforms.name, rating, first_release_date, cover.url;
search "{title}";
limit 10;
```

Mapping Zod de la réponse IGDB avant utilisation.

### `src/infrastructure/api/hltb/HLTBProvider.ts`

Implémente le port `HLTBProvider`.

Utiliser le package npm `howlongtobeat` ou implémenter un wrapper HTTP vers l'API non officielle.

```ts
export class HLTBProviderImpl implements HLTBProvider {
  async search(title: string): Promise<HLTBData[]> { ... }
}
```

Retourner `[]` en cas d'échec réseau (ne pas crasher — les données HLTB sont optionnelles).

### `src/application/use-cases/SyncMetadataUseCase.ts`

```ts
export interface SyncMetadataDTO {
  gameId: string
  provider: 'rawg' | 'igdb'
  externalId?: string  // Si déjà connu
}

export class SyncMetadataUseCase {
  constructor(
    private readonly gameRepository: GameRepository,
    private readonly metadataProvider: GameMetadataProvider,
    private readonly hltbProvider: HLTBProvider
  ) {}

  async execute(dto: SyncMetadataDTO): Promise<Game> {
    // 1. Récupérer le jeu
    // 2. Chercher les métadonnées (par externalId ou par titre)
    // 3. Merger : metascore, genres, platform (ne pas écraser les données manuelles)
    // 4. Chercher HLTB par titre
    // 5. Merger hltbMain, hltbCompletionist
    // 6. Persister et retourner le jeu mis à jour
  }
}
```

### `src/infrastructure/config/ApiConfigRepository.ts`

Lit et écrit la config API dans `appDataDir` :

```ts
export interface ApiConfigRepository {
  load(): Promise<ApiConfig>
  save(config: ApiConfig): Promise<void>
}
```

---

## Tests attendus

### Tests unitaires (mocks fetch)

Utiliser `vi.stubGlobal('fetch', ...)` ou `msw` pour mocker les requêtes HTTP.

### `src/tests/infrastructure/RAWGProvider.spec.ts`

| Cas | Comportement attendu |
|-----|---------------------|
| Réponse valide | Retourne `GameMetadata[]` correctement mappé |
| Clé API manquante | Lance `ProviderUnavailableError` |
| Réseau KO (fetch throw) | Lance `ProviderUnavailableError` |
| Réponse JSON invalide | Lance erreur de parsing |

### `src/tests/application/SyncMetadataUseCase.spec.ts`

| Cas | Comportement attendu |
|-----|---------------------|
| Sync réussie | Jeu mis à jour avec metascore + hltb |
| HLTB indisponible | Jeu quand même mis à jour sans hltb (graceful) |
| Provider indisponible | Erreur propagée, jeu non modifié |
| Jeu inexistant | `NotFoundError` |

---

## Critères d'acceptation

- [ ] `npm run test` passe (toutes les phases)
- [ ] `npm run typecheck` passe
- [ ] Chaque provider valide la réponse API avec Zod
- [ ] `ProviderUnavailableError` levée si réseau KO (jamais un crash)
- [ ] HLTB indisponible = graceful degradation (pas d'erreur bloquante)
- [ ] Aucune clé API hardcodée dans le code
- [ ] Config API stockée hors du repo

---

## Ce qui n'est PAS dans cette phase

- Aucune UI pour saisir les clés API (Phase 08)
- Aucun bouton "Sync" dans l'interface (Phase 07)
- Aucun cache de résultats API (évolution future)
