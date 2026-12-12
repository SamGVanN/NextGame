# Phase 05 — Journal

En cours depuis le 2026-12-12. Reste : les vraies fixtures IGDB (voir « Reste à faire »).

## Résumé

- RAWG sert à la recherche et à l'ajout des jeux (`searchMetadata`).
- IGDB complète un jeu à la demande (`searchIgdbMetadata`).
- `applyMetadata` remplit les champs vides et ne remplace que les champs cochés, selon la règle
  pure `pickEnrichment` du domaine.
- Les paramètres (clés, jeton IGDB) sont dans `tauri-plugin-store` et vérifiés à la lecture.
  Ils passent par `getProviderSettings` et `saveProviderSettings`.
- `testProviderConnection` renvoie la nature de l'échec.
- Les échecs deviennent des `ProviderError` journalisées, sans clé, secret ni jeton.

Les décisions de conception sont dans « Changements de périmètre » du PRD. Le propriétaire en a
précisé ou ajouté en cours de route :
- RAWG seul pour la recherche, IGDB en complément manuel ;
- HowLongToBeat retiré, durées à la main ;
- choix automatique d'un candidat quand un seul porte exactement le titre tapé
  (`findExactMatch`), sinon fenêtre de choix en phase 07.

## Critères d'acceptation

- [ ] Fournisseurs testés avec des réponses enregistrées, sans réseau. **Non coché** :
  - RAWG (`rawg-provider.spec.ts`, 21 tests) et IGDB (`igdb-provider.spec.ts`, 33 tests)
    couvrent les quatre cas : résultat normal, aucun résultat, réponse invalide, erreur HTTP.
    Ils couvrent aussi réseau absent et clé absente, avec `FakeHttp`.
  - Fixtures RAWG **réelles**, enregistrées le 2026-12-12 avec la clé du classeur Excel, à la
    demande du propriétaire. La clé n'a jamais été affichée ni écrite dans le dépôt. Les
    vérifications : le script remplace la clé et refuse un fichier qui en contient une ; une
    recherche de la clé RAWG, de la clé RapidAPI du classeur et de leurs 8 premiers
    caractères ne trouve rien dans les fichiers suivis ; les seules chaînes de 32 caractères
    hexadécimaux sont des noms d'images `media.rawg.io`. Les copies du classeur ont ensuite été
    supprimées.
  - Fixtures IGDB encore **provisoires** : le classeur n'a pas d'identifiants Twitch. Le
    script les enregistrera dès que `IGDB_CLIENT_ID` et `IGDB_CLIENT_SECRET` seront fournis ; il
    saute une API dont les clés manquent.
  - HowLongToBeat est retiré du périmètre (changement validé) : le critère ne porte plus que
    sur RAWG et IGDB.
- [x] `applyMetadata` ne modifie aucun champ rempli non coché :
  - test « never changes a filled field that is not ticked: only the empty ones are filled »
    de `src/tests/application/use-cases/metadata.spec.ts`. Le jeu y a Metascore, jaquette,
    date, état de sortie et durée remplis ; seul `rawgId`, vide, change ;
  - complété par `src/tests/domain/enrichment.spec.ts` (7 tests) ;
  - contre-épreuve : en remplaçant la condition de `pickEnrichment` par un remplacement
    systématique, 3 tests de `metadata.spec.ts` échouent.
- [x] Jeton IGDB expiré renouvelé, avec une horloge simulée (`igdb-provider.spec.ts`) :
  - « is renewed automatically once the clock passes its expiry, and kept before » ;
  - les bornes de la marge de 60 s ;
  - le renouvellement après un 401.
  Contre-épreuve : sans contrôle d'expiration, 3 tests échouent.
- [x] Sans clé, erreur qui dit quoi configurer :
  - RawgProvider : « No RAWG API key: create a free one on https://rawg.io/apidocs, then
    enter it in Settings », sans aucune requête envoyée (`rawg-provider.spec.ts`) ;
  - `searchMetadata` transmet cette erreur telle quelle (`metadata.spec.ts`) ;
  - même chose pour IGDB.
- [x] Scénario RAWG réel dans le guide de recette : R05-1 (recherche réelle, sans CORS), plus
  R05-2 à R05-4 (clé absente, clé fausse, réseau coupé, champs vides seulement, jeton IGDB
  expiré).
- [x] Clés absentes des logs et des messages :
  - tests « keeps the key out of every message and log » (RAWG, 4 cas) et « keeps the secret
    and the tokens out of every message and log » (IGDB, 4 cas), avec `MemoryLogger` ;
  - `hideSecrets` testé sous ses trois formes (brute, URI, formulaire) ;
  - contre-épreuve : sans `hideSecrets`, 9 tests échouent.
  À refaire après l'enregistrement des fixtures : `grep` des clés réelles sur
  `src/tests/fixtures/`.
- [x] `npm run check` passe : 604 tests (sortie plus bas).

## Écarts avec le PRD

- **Fuite trouvée et corrigée pendant les tests** : le message de l'analyseur JSON de V8 cite
  le début du corps, tronqué (`Unexpected token 'e', "test-rawg-k"... is not valid JSON`). Un
  préfixe de clé échappait ainsi à l'effacement. Le message de l'analyseur n'est plus repris.
- Vérification du code des plugins avant de coder :
  - `tauri-plugin-http` 2.10.0, `src/error.rs` : les erreurs `reqwest` et « url not allowed on
    the configured scope: {0} » citent l'URL, d'où l'effacement des secrets ;
  - même plugin, `src/commands.rs` : sans configuration de portée des redirections, une
    redirection peut quitter les domaines autorisés. Les appels passent donc
    `maxRedirections: 0` ;
  - `tauri-plugin-store` 2.5.1, `src/store.rs` : un chemin relatif est résolu dans
    `BaseDirectory::AppData`, donc `<appDataDir>/settings.json`, comme le dit data-safety.md.
- Ajouts que le PRD ne liste pas :
  - `ApiClient` (`src/infrastructure/api/apiClient.ts`) ;
  - `ConsoleLogger` ;
  - la règle de domaine `enrichment.service.ts` ;
  - `scripts/record-api-fixtures.mjs` ;
  - les doublures `FakeHttp`, `FakeMetadataProvider`, `InMemorySettingsRepository`,
    `MemoryLogger`.
- `GameMetadata` gagne `releaseState` (état proposé), et `MetadataCandidate` étend
  `GameMetadata`.
- Un fichier `settings.json` abîmé : `getProviderSettings` le signale ; `saveProviderSettings`
  le remplace par les valeurs saisies, comme le demande le message.
- `testProviderConnection` fait une vraie recherche (« Tetris ») : c'est la façon la plus sûre
  de vérifier la clé et le jeton.
- Une réponse HTTP 429 ou 5xx est classée `unexpected_response`.
- Les messages restent en anglais (traduction en phase 06).
- Choix automatique : `findExactMatch` compare les titres sans majuscules, accents ni
  ponctuation, et ne choisit que s'il y a exactement un candidat de ce titre. Contre-épreuve :
  avec « au moins un » au lieu de « exactement un », les tests « DOOM » du domaine et de
  `searchMetadata` échouent. La comparaison porte sur la page renvoyée (10 candidats) : un
  homonyme plus loin dans les résultats de RAWG ne serait pas vu.
- `searchMetadata` et `searchIgdbMetadata` renvoient `{ candidates, match }` au lieu d'une
  liste.
- Fixture « aucun résultat » de RAWG : un seul mot absurde (`qxzvqxzvqxzvkwpj`), car une phrase
  absurde renvoie quand même des jeux approchants.
- La réponse « clé refusée » réelle de RAWG est un 401 « The API key is not found ».

## Reste à faire

1. **Fixtures IGDB réelles** : lancer `scripts/record-api-fixtures.mjs` avec les identifiants
   Twitch (commande dans api-providers.md), adapter les valeurs attendues de
   `igdb-provider.spec.ts`, vérifier qu'aucun secret n'est dans `src/tests/fixtures/`.
HowLongToBeat : décidé, retiré (changement de périmètre du PRD). Sa recherche interne est
protégée par un jeton anti-robots (`/api/search/site/init`, puis `POST /api/search/site` avec
`x-auth-token`, constaté le 2026-12-12 dans le code du site), et l'appel automatisé de cette
recherche a été refusé pendant la session. Le port `DurationProvider` et le type
`DurationCandidate` sont supprimés ; `pickEnrichment` ne porte plus sur les durées.

## Vérifications (2026-12-12)

Lancées depuis `d:\SamPerso\Repos\NextGame` (PowerShell), sur la branche
`phase/05-api-providers`.

`npm run check` (après les fixtures RAWG réelles, le retrait de HLTB et `findExactMatch`) :

```
 Test Files  39 passed (39)
      Tests  616 passed (616)
```

`npm run test:coverage` (domaine, application et infrastructure) :

```
Statements   : 100% ( 811/811 )
Branches     : 100% ( 415/415 )
Functions    : 100% ( 271/271 )
Lines        : 100% ( 708/708 )
```

`npm run build` : « Wrote site to "build" ✔ done ».

`cargo check` : aucun avertissement ; `tauri-build` valide les permissions HTTP et Store.
`cargo test` : 5 tests passés.

Dépendances (skill `dependency-compatibility`) :
- `@tauri-apps/plugin-http` 2.10.0 dépend de `@tauri-apps/api` ^2.13.0, et
  `@tauri-apps/plugin-store` 2.5.1 de ^2.12.0 ; la version installée est 2.13.0 ;
- crates `tauri-plugin-http` 2.10.0 et `tauri-plugin-store` 2.5.1, sur `tauri` 2.13.0
  (`cargo tree -i tauri`) ;
- `npm audit` identique avant et après : 0 vulnérabilité en production, les 8 mêmes en dev
  (1 faible, 6 modérées, 1 élevée).

`npm run tauri dev` : non lancé, essais reportés à la recette de la phase 09 (R05-1 à R05-4).

## Suites

- Un fichier de log persistant (`tauri-plugin-log`) : aujourd'hui, le journal ne va que dans la
  console de la webview, perdue à la fermeture.
- `ProviderError` pour une réponse « Twitch » porte le libellé IGDB (« IGDB answered HTTP
  500 ») : suffisant pour l'utilisateur, à affiner si besoin.
- Un candidat RAWG suffit à `addGame` (titre, Metascore, jaquette, date, `rawgId`, état) : la
  phase 07 assemble les deux ; un use case dédié n'a pas été jugé utile.
