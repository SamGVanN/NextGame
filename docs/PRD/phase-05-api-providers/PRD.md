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
- [ ] `applyMetadata` ne modifie aucun champ déjà rempli qui n'est pas coché (test dédié).
- [ ] Le jeton IGDB expiré est renouvelé automatiquement (test avec horloge simulée).
- [ ] Sans clé configurée, `searchMetadata` renvoie une erreur qui dit quoi configurer.
- [ ] Un scénario « recherche RAWG réelle, sans blocage CORS » est ajouté à la section
  Phase 05 du [guide de recette](../phase-09-recette/GUIDE.md).
- [ ] Les clés n'apparaissent dans aucun log.
- [ ] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Critère « recherche RAWG réelle dans `npm run tauri dev` » remplacé par un scénario ajouté au guide de recette de la phase 09 | Le propriétaire fait le moins d'essais manuels possible avant la fin de la phase 08 : ils sont regroupés dans la recette de la phase 09, sur l'application finale. Validé par le propriétaire du projet |
