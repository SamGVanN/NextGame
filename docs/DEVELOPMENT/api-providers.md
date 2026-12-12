# Fournisseurs de métadonnées — NextGame

Tous les appels passent par `tauri-plugin-http` (pas de CORS, URLs autorisées dans
`src-tauri/capabilities/`, redirections refusées, réponse attendue en 15 s au plus). Chaque
réponse est validée avec Zod puis par les factories du domaine avant de devenir un candidat :
une réponse inattendue donne une erreur explicite, jamais une donnée à moitié remplie. Les
règles d'enrichissement (choix du candidat par l'utilisateur, champs vides seulement) sont dans
[domain-model.md](../REFERENCE/domain-model.md#règles-denrichissement-des-métadonnées).

Chaque recherche n'appelle **qu'une** API, et ses résultats ne sont jamais fusionnés avec ceux
d'une autre. Un candidat porte toutes ses métadonnées : l'appliquer n'appelle pas le réseau.

| Fournisseur | Rôle | Obligatoire | Fournit |
|---|---|---|---|
| RAWG | Recherche, découverte et ajout d'un jeu (`searchMetadata`) | Non, mais recommandé | Metascore, jaquette, date de sortie, état TBA, `rawgId` |
| IGDB | Complément d'un jeu existant, par une action manuelle (`searchIgdbMetadata`) | Non | Jaquette et date de sortie quand RAWG ne les a pas, `igdbId` |
| HowLongToBeat | Durées | Non | Main, Main + Extra, Completionist |

Sans clé ni connexion, l'application reste entièrement utilisable : tout se saisit à la main.

## Erreurs et secrets

- Tout échec devient une `ProviderError` (`src/application/errors/`) dont la nature dit quoi
  faire : `not_configured` (saisir la clé dans Paramètres), `invalid_credentials` (la
  vérifier), `network_error` (vérifier la connexion), `unexpected_response` (saisir à la main).
  `testProviderConnection` renvoie la même nature, pour le bouton « Tester ».
- Chaque échec est journalisé par le port `Logger` : en erreur pour une réponse inattendue, en
  information pour les autres (l'utilisateur les voit, avec quoi faire).
- Clés, secrets et jetons sont retirés de tout message (`hideSecrets` dans
  `src/infrastructure/api/apiClient.ts`) : les erreurs du plugin HTTP citent l'URL, qui contient
  la clé RAWG. Le message de l'analyseur JSON n'est jamais repris : il cite le début du corps,
  tronqué, qu'un effacement ne reconnaîtrait pas.

## RAWG

- Clé gratuite à créer sur https://rawg.io/apidocs, saisie dans les paramètres.
- Recherche : `GET https://api.rawg.io/api/games?key=<clé>&search=<titre>&page_size=10`. Elle
  donne déjà tout ce qui sert : pas d'appel au détail d'un jeu.
- La clé passe **dans l'URL**, pas dans un en-tête. RAWG la répète dans le champ `next` de ses
  réponses : le script d'enregistrement des fixtures la remplace.
- Champs utilisés : `id`, `name`, `released`, `tba` (propose l'état de sortie `tba`),
  `background_image`, `metacritic`, et `platforms[].platform.name` pour l'affichage seulement.
- Une réponse 401 ou 403 est une clé refusée (constaté : 401 « The API key is not found »).
- La recherche est approximative : une phrase sans rapport renvoie quand même des jeux (essai
  du 2026-12-12 : 46 806 résultats). `search_exact=true` peut répondre vide, mais classe moins
  bien les vrais jeux (« witcher 3 » met « The Witcher 3: Wild Hunt » en 4ᵉ position) : il n'est
  pas utilisé.
- Les conditions d'utilisation de RAWG demandent de le citer comme source, avec un lien :
  à afficher dans l'interface (fiche du jeu ou page « À propos »).

## IGDB

- Demande un **Client ID et un Client Secret Twitch** : application à créer sur
  https://dev.twitch.tv/console. L'utilisateur saisit ses propres identifiants ; aucun secret
  n'est livré dans l'application.
- Jeton : `POST https://id.twitch.tv/oauth2/token`, paramètres `client_id`, `client_secret` et
  `grant_type=client_credentials` **dans le corps** (jamais dans l'URL). Il expire (environ
  60 jours) : il est stocké dans `settings.json` avec sa date d'expiration, renouvelé quand il
  expire dans moins de 60 s, et renouvelé une fois quand IGDB répond 401 (la recherche est
  alors relancée une seule fois). Twitch refuse des identifiants par 400, 401 ou 403.
  Changer le Client ID ou le Client Secret dans les paramètres efface le jeton.
- Requêtes : `POST https://api.igdb.com/v4/games` avec les en-têtes `Client-ID` et
  `Authorization: Bearer <jeton>`, corps en syntaxe Apicalypse
  (`search "<titre>"; fields name, first_release_date, cover.image_id, platforms.name; limit 10;`).
  Les guillemets et barres obliques inverses du titre deviennent des espaces.
- `first_release_date` est un timestamp Unix en secondes. Jaquette :
  `https://images.igdb.com/igdb/image/upload/t_cover_big/<image_id>.jpg`.
- IGDB n'a pas de Metascore. Limite : 4 requêtes par seconde ; une recherche n'en fait qu'une,
  plus le jeton s'il faut le renouveler.

## HowLongToBeat

- **Pas d'API officielle.** Le site a une recherche interne dont le format change sans
  préavis ; le classeur Excel passait par un petit serveur Python local pour la même raison.
- **En attente de décision (phase 05)** : depuis fin 2024, cette recherche interne est protégée
  par un jeton anti-robots (`/api/search/site/init`, puis `POST /api/search/site` avec
  l'en-tête `x-auth-token`, constaté le 2026-12-12 dans le code du site). L'adaptateur n'est pas
  écrit et HowLongToBeat n'est pas dans les URL autorisées ; voir le LOG de la phase 05.
- L'adaptateur est isolé dans `src/infrastructure/api/hltb/` pour pouvoir être réparé seul.
  Quand il échoue, l'utilisateur voit un message clair (« HowLongToBeat ne répond pas comme
  prévu, saisissez les durées à la main ») et l'erreur est journalisée.
- Les durées arrivent en heures décimales : conversion en minutes entières ; `0` devient `null`.

## Cache

Pas de table de cache séparée : les valeurs récupérées sont enregistrées **sur le jeu**, ce qui
évite de rappeler l'API (comme l'onglet HLTBCache de l'Excel). Un bouton « Rafraîchir » relance
la recherche pour un jeu et affiche, champ par champ, la valeur actuelle et la valeur trouvée :
l'utilisateur coche celles à remplacer.

## Fixtures des tests

Les tests des adaptateurs rejouent des réponses enregistrées dans `src/tests/fixtures/`, sans
réseau. Pour les réenregistrer (une API a changé de format) :

```powershell
$env:RAWG_API_KEY='…'; $env:IGDB_CLIENT_ID='…'; $env:IGDB_CLIENT_SECRET='…'
node scripts/record-api-fixtures.mjs
```

Le script remplace les clés par des noms (`RAWG_API_KEY`…) et refuse d'écrire un fichier qui
en contiendrait encore une. Le jeton Twitch n'est jamais enregistré : `twitch/token.json` est
écrit à la main. Après un réenregistrement, adapter les valeurs attendues des tests.
