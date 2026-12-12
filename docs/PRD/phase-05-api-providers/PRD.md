# PRD — Phase 05 : Métadonnées (API)

## Objectif

Compléter une fiche de jeu depuis RAWG, IGDB et HowLongToBeat, sans jamais écraser une saisie
sans l'accord de l'utilisateur. Détails techniques dans
[api-providers.md](../../DEVELOPMENT/api-providers.md), règles dans
[domain-model.md](../../REFERENCE/domain-model.md#règles-denrichissement-des-métadonnées).

## Dépendances

Phase 03.

## Périmètre

### Paramètres

- Plugin `tauri-plugin-store`. Port `SettingsRepository` dans `src/application/ports/` (les
  paramètres ne sont pas un concept métier) et son implémentation `StoreSettingsRepository`.
- Contenu : clé RAWG, Client ID et Client Secret IGDB, jeton IGDB et sa date d'expiration.

### Fournisseurs (`src/infrastructure/api/`)

- Plugin `tauri-plugin-http`, URLs autorisées limitées à RAWG, Twitch, IGDB et HLTB.
- `RawgProvider` et `IgdbProvider` implémentent `GameMetadataProvider` ; IGDB renouvelle son
  jeton automatiquement.
- `HltbProvider` implémente `DurationProvider` (heures → minutes, `0` → `null`).
- Chaque réponse est validée par un schéma Zod. Une réponse inattendue donne une erreur
  explicite, journalisée, jamais une donnée à moitié remplie.

### Use cases

| Use case | Effet |
|---|---|
| `searchMetadata(title)` | Candidats RAWG, complétés par IGDB s'il est configuré |
| `applyMetadata(gameId, candidat, champsÀRemplacer)` | Remplit les champs vides ; ne remplace une valeur existante que pour les champs cochés |
| `searchDurations(title)` | Candidats HLTB |
| `applyDurations(gameId, candidat, champsÀRemplacer)` | Même règle |
| `testProviderConnection(fournisseur)` | Vérifie une clé ou des identifiants |

## Hors périmètre

Interface (07 et 08), table de cache, mise à jour automatique en arrière-plan, plateformes et
genres venant des API.

## Critères d'acceptation

- [ ] Chaque fournisseur est testé avec des réponses enregistrées (`src/tests/fixtures/`),
  sans réseau : résultat normal, aucun résultat, réponse invalide, erreur HTTP.
- [x] `applyMetadata` ne modifie aucun champ déjà rempli qui n'est pas coché (test dédié).
- [x] Le jeton IGDB expiré est renouvelé automatiquement (test avec horloge simulée).
- [x] Sans clé configurée, `searchMetadata` renvoie une erreur qui dit quoi configurer.
- [x] Un scénario « recherche RAWG réelle, sans blocage CORS » est ajouté à la section
  Phase 05 du [guide de recette](../phase-09-recette/GUIDE.md).
- [x] Les clés n'apparaissent dans aucun log.
- [x] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Critère « recherche RAWG réelle dans `npm run tauri dev` » remplacé par un scénario ajouté au guide de recette de la phase 09 | Le propriétaire fait le moins d'essais manuels possible avant la fin de la phase 08 : ils sont regroupés dans la recette de la phase 09, sur l'application finale. Validé par le propriétaire du projet |
| 2026-12-12 | RAWG sert seul à la recherche, à la découverte et à l'ajout d'un jeu : `searchMetadata(title)` n'appelle que RAWG, et sans clé RAWG l'erreur demande de la saisir. IGDB ne sert qu'en complément, par une action manuelle sur un jeu : nouveau use case `searchIgdbMetadata(title)`. `applyMetadata` accepte un candidat de l'un ou de l'autre, avec la même règle des champs vides. Pas de use case d'ajout dédié : un candidat RAWG fournit déjà ce qu'il faut à `addGame` | Un seul appel, pas de fusion de résultats : l'ajout d'un jeu reste court et simple. Associer d'office un résultat IGDB à un résultat RAWG serait de plus un « premier résultat » appliqué automatiquement, ce que domain-model.md interdit. Validé par le propriétaire du projet |
| 2026-12-12 | Un candidat porte toutes ses métadonnées ; `applyMetadata` n'appelle pas le réseau et revalide le candidat reçu. `getDetails` est retiré du port `GameMetadataProvider` ; « Rafraîchir » relance une recherche | La recherche RAWG renvoie déjà Metascore, jaquette, date et état TBA : le détail ne servait à rien. Validé par le propriétaire du projet |
| 2026-12-12 | Champs applicables : Metascore, jaquette, date de sortie, `rawgId` ou `igdbId`, et l'état de sortie proposé (`tba` quand RAWG l'indique), appliqué seulement si sa case est cochée car il n'est jamais vide. Le titre n'est jamais modifié | `releaseState` est obligatoire : la règle des champs vides ne s'y applique pas. Validé par le propriétaire du projet |
| 2026-12-12 | Use cases ajoutés : `getProviderSettings` et `saveProviderSettings` | La page Paramètres (phase 08) ne peut pas importer l'infrastructure. Validé par le propriétaire du projet |
| 2026-12-12 | `testProviderConnection` couvre RAWG et IGDB, avec les paramètres enregistrés, et renvoie `ok`, `not_configured`, `invalid_credentials`, `network_error` ou `unexpected_response` | Le bouton « Tester » de la phase 08 doit distinguer clé invalide et absence de réseau ; HLTB n'a pas d'identifiants. Validé par le propriétaire du projet |
| 2026-12-12 | Erreurs des fournisseurs : `ProviderError` (fournisseur et nature de l'échec), messages en anglais comme dans les phases 01 à 04. Journalisation par un port `Logger` (console) ; un fichier de log persistant va aux Suites | L'application n'a pas encore de logger ; le port permet de vérifier par test qu'aucune clé n'est journalisée. Validé par le propriétaire du projet |
| 2026-12-12 | Les clés, secrets et jetons sont effacés de tout message d'erreur ; le Client Secret Twitch passe dans le corps de la requête, pas dans l'URL | La clé RAWG est dans l'URL, et les erreurs du client HTTP citent l'URL. Validé par le propriétaire du projet |
| 2026-12-12 | Fixtures RAWG et IGDB enregistrées depuis les vraies API par le propriétaire (clé dans une variable d'environnement), puis vérifiées sans clé | Des réponses réelles sont plus fidèles que des réponses écrites d'après la documentation. Validé par le propriétaire du projet |
| 2026-12-12 | Jeton IGDB renouvelé 60 s avant son expiration, ou une fois après une réponse 401 (la requête est alors relancée une seule fois). Pas de limiteur de débit | Une recherche ne fait qu'une requête IGDB ; la limite est de 4 par seconde. Validé par le propriétaire du projet |
| 2026-12-12 | **HowLongToBeat retiré** de la phase et de l'application : ni `HltbProvider`, ni port `DurationProvider` (supprimé avec le type `DurationCandidate`), ni `searchDurations`, ni `applyDurations` ; HLTB n'est pas dans les URL autorisées. Le premier critère ne porte plus que sur RAWG et IGDB. Les durées se saisissent à la main | La recherche interne du site est protégée par un jeton anti-robots : la reproduire contournerait une protection voulue par le site, et casserait à chacun de ses changements. Validé par le propriétaire du projet |
| 2026-12-12 | Le code choisit seul un candidat quand **un seul** porte exactement le titre tapé (sans majuscules, accents ni ponctuation) ; sinon la liste est soumise à l'utilisateur dans une fenêtre (phase 07). `searchMetadata` et `searchIgdbMetadata` renvoient `{ candidates, match }` ; règle `findExactMatch` du domaine, et domain-model.md modifié | RAWG renvoie presque toujours plusieurs résultats ; choisir quand le titre est sans ambiguïté évite une fenêtre inutile, sans revenir au « premier résultat » de l'Excel. Validé par le propriétaire du projet |
| 2026-12-12 | Si la recherche HLTB est bloquée, la solution (feature `unsafe-headers` du plugin HTTP, ou retrait de HLTB de la phase) est décidée avec le propriétaire avant d'écrire l'adaptateur | Pas d'API officielle, protection anti-robots signalée depuis fin 2024. Validé par le propriétaire du projet |
