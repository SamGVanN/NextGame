# API Providers — NextGame

> Les APIs gaming changent, meurent, ou limitent leur accès. L'interface `GameMetadataProvider` isole le domaine de ces aléas.

---

## Principe

Le domaine définit un **port** (`GameMetadataProvider`).
L'infrastructure fournit des **adapters** (RAWG, IGDB, HLTB).

```
domain/ports/GameMetadataProvider  ←  interface (contrat)
infrastructure/api/rawg/           ←  RAWGProvider
infrastructure/api/igdb/           ←  IGDBProvider
infrastructure/api/hltb/           ←  HLTBProvider
```

---

## Interface principale

```ts
// domain/ports/GameMetadataProvider.ts

interface GameMetadata {
  title: string
  platform?: string
  genres?: string[]
  metascore?: number
  releaseYear?: number
  coverUrl?: string
  description?: string
  externalId?: string
  source: string  // "rawg" | "igdb" | "hltb"
}

interface GameMetadataProvider {
  readonly name: string
  search(title: string): Promise<GameMetadata[]>
  getById(externalId: string): Promise<GameMetadata | null>
}
```

---

## Interface HLTB (spécialisée)

```ts
// domain/ports/HLTBProvider.ts

interface HLTBData {
  title: string
  mainStory: number | null        // minutes
  mainExtra: number | null        // minutes
  completionist: number | null    // minutes
}

interface HLTBProvider {
  search(title: string): Promise<HLTBData[]>
}
```

---

## Adapters prévus

### RAWGProvider
- API gratuite, clé API simple (inscription sur rawg.io)
- Bonne couverture générale

```ts
// infrastructure/api/rawg/RAWGProvider.ts
class RAWGProvider implements GameMetadataProvider {
  readonly name = 'rawg'
  constructor(private readonly apiKey: string) {}
  async search(title: string): Promise<GameMetadata[]> { /* ... */ }
  async getById(id: string): Promise<GameMetadata | null> { /* ... */ }
}
```

### IGDBProvider
- Gratuit, nécessite Twitch OAuth (Client ID + token)
- Très complet, recommandé pour les données riches

```ts
// infrastructure/api/igdb/IGDBProvider.ts
class IGDBProvider implements GameMetadataProvider {
  readonly name = 'igdb'
  constructor(private readonly clientId: string, private readonly accessToken: string) {}
  async search(title: string): Promise<GameMetadata[]> { /* ... */ }
  async getById(id: string): Promise<GameMetadata | null> { /* ... */ }
}
```

### HLTBProvider
- API non officielle de howlongtobeat.com
- Spécialisée dans les durées de jeu

```ts
// infrastructure/api/hltb/HLTBProvider.ts
class HLTBProviderImpl implements HLTBProvider {
  async search(title: string): Promise<HLTBData[]> { /* ... */ }
}
```

---

## Gestion des erreurs

Chaque adapter doit gérer :
- **Timeout** → mode offline graceful, pas de crash
- **Rate limit** → retry avec backoff exponentiel
- **Erreur d'auth** → message clair à l'utilisateur

```ts
// shared/utils/apiError.ts
class ProviderUnavailableError extends Error {
  constructor(public readonly providerName: string, cause: unknown) {
    super(`Provider ${providerName} unavailable`)
    this.cause = cause
  }
}
```

---

## Configuration des clés API

Stockage local dans `appDataDir` (dossier Tauri), jamais en dur dans le code.

```ts
// infrastructure/config/ApiConfig.ts
interface ApiConfig {
  rawgApiKey?: string
  igdbClientId?: string
  igdbAccessToken?: string
}
```

---

## Statut des providers

| Provider | Auth | Données | Statut |
|----------|------|---------|--------|
| RAWG | Clé API simple | Généraliste | 🟡 Planifié |
| IGDB | Twitch OAuth | Très complètes | 🟡 Planifié |
| HLTB | Aucune | Durées uniquement | 🟡 Planifié |
