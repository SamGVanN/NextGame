# PRD — Phase 05 : API Providers

## 📌 Résumé

Implémenter les **adapters** pour les APIs externes de métadonnées gaming (RAWG, IGDB, HLTB). Ces adapters implémentent les ports définis dans le domaine et permettent d'enrichir les jeux avec des métadonnées automatiques (cover, genres, metascore, durée).

---

## 🎯 Contexte

**Problème** : L'utilisateur peut manuellement saisir les métadonnées de ses jeux, mais c'est fastidieux et source d'erreurs. Les APIs gaming permettent d'**automatiser** la récupération de :
- **RAWG** : Titre, plateformes, genres, metascore, image de couverture, date de sortie
- **IGDB** : Titre, plateformes, genres, rating, date de sortie, image de couverture
- **HLTB** : Durée main story, durée completionist, durée 100%

**Phases précédentes** :
- Phase 01 : Définition des ports `GameMetadataProvider` et `HLTBProvider`
- Phase 03 : Use cases de base

**Objectif** : Créer des implémentations concrètes des ports pour chaque API, avec :
- Validation des réponses API avec Zod
- Gestion des erreurs réseau
- Timeout et fallback
- **Graceful degradation** (HLTB optionnel, pas bloquant)

**Règle absolue** : **Aucun appel réseau direct depuis le domaine ou les use cases.** Tout passe par les ports.

---

## ✅ In Scope

### Configuration API
- [ ] `src/infrastructure/config/ApiConfig.ts` — Schéma et type de configuration
  ```typescript
  import { z } from 'zod';
  
  export const ApiConfigSchema = z.object({
    rawgApiKey: z.string().optional(),
    igdbClientId: z.string().optional(),
    igdbAccessToken: z.string().optional(),
    // HLTB n'a pas besoin de clé (package npm ou API non officielle)
  });
  
  export type ApiConfig = z.infer<typeof ApiConfigSchema>;
  
  export const DEFAULT_API_CONFIG: ApiConfig = {
    rawgApiKey: undefined,
    igdbClientId: undefined,
    igdbAccessToken: undefined,
  };
  ```

- [ ] Stockage dans un fichier JSON dans `appDataDir` Tauri (pas dans le repo)
  - Chemin : `<appDataDir>/api-config.json`

### Repository de Configuration
- [ ] `src/infrastructure/config/ApiConfigRepository.ts`
  ```typescript
  export interface ApiConfigRepository {
    load(): Promise<ApiConfig>;
    save(config: ApiConfig): Promise<void>;
  }
  
  export class FilesystemApiConfigRepository implements ApiConfigRepository {
    constructor(private readonly configPath: string) {}
    
    async load(): Promise<ApiConfig> {
      // Lire le fichier JSON, retourner DEFAULT si inexistant
    }
    
    async save(config: ApiConfig): Promise<void> {
      // Écrire le fichier JSON (créer le dossier si nécessaire)
    }
  }
  ```

### Provider RAWG
- [ ] `src/infrastructure/api/rawg/RAWGProvider.ts`
  - Implémente `GameMetadataProvider`
  - Endpoint : `GET https://api.rawg.io/api/games`
  - Paramètres : `search={title}`, `key={apiKey}`
  - Timeout : **10 secondes**
  - Mapping Zod de la réponse :
    ```typescript
    const RAWGGameSchema = z.object({
      id: z.number(),
      name: z.string(),
      metacritic: z.number().nullable(),
      released: z.string().nullable(),
      genres: z.array(z.object({ name: z.string() })),
      platforms: z.array(z.object({
        platform: z.object({ name: z.string() })
      })).nullable(),
      background_image: z.string().nullable(),
    });
    ```
  - Gestion des erreurs :
    - Clé API absente → `ProviderUnavailableError`
    - Réseau indisponible → `ProviderUnavailableError`
    - Réponse invalide → `ValidationError` (Zod)

### Provider IGDB
- [ ] `src/infrastructure/api/igdb/IGDBProvider.ts`
  - Implémente `GameMetadataProvider`
  - Endpoint : `POST https://api.igdb.com/v4/games`
  - Headers : `Client-ID: {clientId}`, `Authorization: Bearer {accessToken}`
  - Body : IGDB query language
    ```
    fields name, genres.name, platforms.name, rating, first_release_date, cover.url;
    search "{title}";
    limit 10;
    ```
  - Timeout : **10 secondes**
  - Mapping Zod de la réponse
  - Gestion des erreurs : identiques à RAWG

### Provider HLTB
- [ ] `src/infrastructure/api/hltb/HLTBProvider.ts`
  - Implémente `HLTBProvider` (port séparé)
  - Utilisation du package npm **`howlongtobeat`** (recommandé)
    - OR : Wrapper HTTP vers l'API non officielle
  - Méthode : `search(title: string): Promise<HLTBData[]>`
  - **Graceful degradation** : Retourner `[]` en cas d'échec (ne **JAMAIS** crasher)
  - Pas de timeout strict (optionnel, pas bloquant)

### Use Case de Synchronisation
- [ ] `src/application/use-cases/SyncMetadataUseCase.ts`
  - Fusionne les données API avec les jeux existants
  - **Ne pas écraser** les données manuelles (ex: notes, manualRank)
  
  ```typescript
  export interface SyncMetadataDTO {
    gameId: string;
    provider: 'rawg' | 'igdb';
    externalId?: string; // Si déjà connu (pour éviter une recherche)
  }
  
  export class SyncMetadataUseCase {
    constructor(
      private readonly gameRepository: GameRepository,
      private readonly metadataProvider: GameMetadataProvider,
      private readonly hltbProvider: HLTBProvider
    ) {}
    
    async execute(dto: SyncMetadataDTO): Promise<Game> {
      // 1. Récupérer le jeu
      const game = await this.gameRepository.findById(dto.gameId);
      if (!game) throw new NotFoundError('Game', dto.gameId);
      
      // 2. Chercher les métadonnées (par externalId ou par titre)
      let metadata: GameMetadata | null = null;
      if (dto.externalId) {
        metadata = await this.metadataProvider.getById(dto.externalId);
      } else {
        const results = await this.metadataProvider.search(game.title);
        metadata = results[0] ?? null; // Prendre le premier résultat
      }
      
      // 3. Merger : metascore, genres, platform (ne pas écraser les champs manuels)
      const updatedGame = {
        ...game,
        metascore: metadata?.metascore ?? game.metascore,
        genres: metadata?.genres?.length ? metadata.genres : game.genres,
        platform: metadata?.platform ?? game.platform,
        updatedAt: new Date(),
      };
      
      // 4. Chercher HLTB par titre (graceful)
      try {
        const hltbResults = await this.hltbProvider.search(game.title);
        const hltbData = hltbResults[0];
        updatedGame.hltbMain = hltbData?.hltbMain ?? game.hltbMain;
        updatedGame.hltbCompletionist = hltbData?.hltbCompletionist ?? game.hltbCompletionist;
      } catch {
        // HLTB indisponible → ignorer (graceful degradation)
      }
      
      // 5. Persister et retourner
      await this.gameRepository.save(updatedGame);
      return updatedGame;
    }
  }
  ```

### Erreurs Spécifiques
- [ ] `src/infrastructure/api/errors/ProviderError.ts` — Classe de base
- [ ] `src/infrastructure/api/errors/ProviderUnavailableError.ts` — Provider non disponible
- [ ] `src/infrastructure/api/errors/ProviderTimeoutError.ts` — Timeout dépassé
- [ ] `src/infrastructure/api/errors/NoResultsError.ts` — Aucun résultat trouvé

### Index des Providers
- [ ] `src/infrastructure/api/index.ts` — Export centralisé
  ```typescript
  export * from './rawg/RAWGProvider';
  export * from './igdb/IGDBProvider';
  export * from './hltb/HLTBProvider';
  export * from './errors';
  ```

---

## ❌ Out of Scope

- [ ] Aucune UI pour saisir les clés API (Phase 08)
- [ ] Aucun bouton "Sync" dans l'interface (Phase 07)
- [ ] Aucune gestion de cache des résultats API
- [ ] Aucune optimisation des requêtes (batch, debounce)
- [ ] Aucune authentification OAuth (IGDB utilise des tokens simples)
- [ ] Aucun fallback automatique entre providers

---

## 👥 Personas / Users

| Persona | Besoin | Impact |
|---------|--------|--------|
| **Utilisateur Final** | Enrichir automatiquement ses jeux avec des métadonnées | High |
| **Utilisateur Final** | Ne pas perdre ses données manuelles lors d'une sync | Critical |
| **Développeur** | Avoir des providers robustes et testables | High |

---

## 🔄 User Flows

*Aucun flow utilisateur direct pour cette phase (l'UI sera dans Phase 07).*

**Flow Technique** :
```
1. UI appelle SyncMetadataUseCase.execute({ gameId: '123', provider: 'rawg' })
2. SyncMetadataUseCase récupère le jeu depuis GameRepository
3. SyncMetadataUseCase appelle RAWGProvider.search(game.title)
4. RAWGProvider fait une requête HTTP à l'API RAWG
5. RAWGProvider valide la réponse avec Zod
6. RAWGProvider retourne GameMetadata[] ou lance ProviderUnavailableError
7. SyncMetadataUseCase merge les métadonnées dans le jeu
8. SyncMetadataUseCase appelle HLTBProvider.search() (graceful)
9. SyncMetadataUseCase persiste le jeu mis à jour
10. UI affiche le jeu enrichi
```

---

## 🏗️ Data Model

### Type `GameMetadata` (étendu pour les besoins API)
```typescript
interface GameMetadata {
  title: string;
  platform?: string;
  genres?: string[];
  metascore?: number;
  releaseYear?: number;
  coverUrl?: string;
  description?: string;
  externalId?: string; // ID dans l'API source
  source: 'rawg' | 'igdb' | 'hltb';
}
```

### Type `HLTBData`
```typescript
interface HLTBData {
  title: string;
  hltbMain?: number; // Minutes
  hltbCompletionist?: number; // Minutes
  hltbAll?: number; // Minutes (optionnel)
  source: 'hltb';
}
```

---

## 🔌 Intégrations Externes

| API | Endpoint | Clé requise | Rate Limit | Documentation |
|-----|----------|-------------|------------|---------------|
| **RAWG** | `GET /api/games?search={title}` | API Key (header) | 40/req/min | [rawg.io/apidocs](https://rawg.io/apidocs) |
| **IGDB** | `POST /v4/games` | Client ID + Access Token | 4/req/sec | [igdb.com](https://www.igdb.com/api) |
| **HLTB** | Package npm `howlongtobeat` | Aucune | Illimité | [npmjs.com/howlongtobeat](https://www.npmjs.com/package/howlongtobeat) |

### Clés API à obtenir
- **RAWG** : [Créer un compte](https://rawg.io/login) → [API Keys](https://rawg.io/developers)
- **IGDB** : [Créer un compte Twitch](https://dev.twitch.tv/) → [Register Application](https://dev.twitch.tv/console/apps) → Client ID + Access Token
- **HLTB** : Aucune clé requise (package npm ou API publique)

---

## 📋 Critères d'Acceptation

### Fonctionnel
- [ ] `RAWGProvider.search()` retourne `GameMetadata[]` correctement mappé
- [ ] `IGDBProvider.search()` retourne `GameMetadata[]` correctement mappé
- [ ] `HLTBProvider.search()` retourne `HLTBData[]` ou `[]` (graceful)
- [ ] `SyncMetadataUseCase` merge correctement les métadonnées sans écraser les données manuelles
- [ ] `SyncMetadataUseCase` appelle HLTB même si RAWG/IGDB échoue

### Technique
- [ ] Chaque provider **valide la réponse API avec Zod**
- [ ] `ProviderUnavailableError` est levée si :
  - Clé API manquante
  - Réseau KO (fetch throw)
  - Timeout dépassé (10 secondes)
- [ ] HLTB indisponible → **graceful degradation** (pas d'erreur bloquante)
- [ ] **Aucune clé API hardcodée** dans le code
- [ ] Config API stockée dans `appDataDir` (hors du repo)

### Tests
- [ ] `src/tests/infrastructure/api/RAWGProvider.spec.ts`
  - Utiliser `vi.stubGlobal('fetch', ...)` ou `msw` pour mocker les requêtes HTTP
  - Tests :
    - Réponse valide → retourne `GameMetadata[]` correctement mappé
    - Clé API manquante → lance `ProviderUnavailableError`
    - Réseau KO → lance `ProviderUnavailableError`
    - Réponse JSON invalide → lance erreur de parsing
    - Timeout → lance `ProviderUnavailableError`

- [ ] `src/tests/infrastructure/api/IGDBProvider.spec.ts` — Même couverture
- [ ] `src/tests/infrastructure/api/HLTBProvider.spec.ts`
  - Tests :
    - Réponse valide → retourne `HLTBData[]`
    - Réseau KO → retourne `[]` (graceful)
    - Pas de crash possible

- [ ] `src/tests/application/SyncMetadataUseCase.spec.ts`
  - Tests avec mocks de `GameRepository`, `GameMetadataProvider`, `HLTBProvider`
  - Cas :
    - Sync réussie → jeu mis à jour avec metascore + hltb
    - HLTB indisponible → jeu quand même mis à jour sans hltb
    - Provider indisponible → erreur propagée, jeu non modifié
    - Jeu inexistant → `NotFoundError`

### Performance
- [ ] Timeout de 10 secondes pour RAWG et IGDB
- [ ] HLTB n'a pas de timeout strict (graceful degradation)

---

## ⚠️ Contraintes Techniques

- **Ne JAMAIS** faire de requête réseau dans le domaine ou l'application
- **Ne JAMAIS** faire confiance à une réponse API sans validation Zod
- **Ne JAMAIS** laisser une erreur HLTB bloquer le sync
- **Toujours** gérer le timeout (10 secondes pour RAWG/IGDB)
- **Toujours** masquer les clés API (stockage sécurisé dans appDataDir)
- **Graceful degradation** : HLTB est optionnel, pas bloquant

---

## 📅 Planning & Dépendances

### Dépendances
- ✅ **Phase 00** (Bootstrap) — structure du projet
- ✅ **Phase 01** (Domain Layer) — ports définis
- ✅ **Phase 02** (Persistence Layer) — repository
- ✅ **Phase 03** (Application Use Cases) — use cases de base

### Bloque
- ✅ **Phase 07** (UI Main Views) — a besoin du use case SyncMetadata pour l'UI
- ✅ **Phase 08** (UI Settings) — a besoin des providers pour tester les connexions

### Parallélisation
- ✅ **Peut être parallélisée** avec :
  - Phase 04 (Backup & Export) — **aucune dépendance entre elles**
  - Phase 06 (UI Foundation) — **aucune dépendance entre elles**

⚠️ **Important** : Phase 04, 05, et 06 peuvent toutes être travaillées **en parallèle** après que Phase 03 soit mergée.

### Estimation
- **Complexité** : Élevée (3 APIs différentes, gestion d'erreurs)
- **Temps estimé** : 6-10 heures
- **Nombre de commits** : 10-15
- **Priorité des tests** : **Élevée** (100% couverture pour les providers)

---

## 📚 Références

- `.ia/architecture.md` — Structure des couches
- `.ia/development.md` — Workflow de développement
- `docs/DEVELOPMENT/api-providers.md` — Interface GameMetadataProvider
- [RAWG API Documentation](https://rawg.io/apidocs)
- [IGDB API Documentation](https://www.igdb.com/api)
- [howlongtobeat npm package](https://www.npmjs.com/package/howlongtobeat)

---

## 🎯 Next Steps

Une fois cette phase complétée et mergée sur `main` :
1. **Attendre** que Phase 07 soit prête pour intégrer le bouton Sync dans l'UI
2. **Attendre** que Phase 08 soit prête pour intégrer la configuration des clés API

---

*Document version: 1.0*  
*Last updated: 2026-10-07*  
*Author: AI Agent (with human oversight)*
