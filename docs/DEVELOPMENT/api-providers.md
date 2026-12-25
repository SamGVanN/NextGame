# Fournisseurs de métadonnées — NextGame

Tous les appels passent par `tauri-plugin-http` (pas de CORS, URLs autorisées dans
`src-tauri/capabilities/`, redirections refusées, réponse attendue en 15 s au plus). Chaque
réponse est validée avec Zod puis par les factories du domaine avant de devenir un candidat :
une réponse inattendue donne une erreur explicite, jamais une donnée à moitié remplie. Les
règles d'enrichissement (choix du candidat par l'utilisateur, champs vides seulement) sont dans
[domain-model.md](../REFERENCE/domain-model.md#règles-denrichissement-des-métadonnées).

Chaque recherche n'appelle **qu'une** API, et ses résultats ne sont jamais fusionnés avec ceux
d'une autre. Elle renvoie `{ candidates, match }` : `match` est le seul candidat qui porte
exactement le titre tapé, que le code peut prendre sans demander ; s'il est `null`, l'interface
montre les candidats dans une fenêtre et l'utilisateur choisit. Un candidat porte toutes ses
métadonnées : l'appliquer n'appelle pas le réseau.

| Fournisseur | Rôle | Obligatoire | Fournit |
|---|---|---|---|
| RAWG | Recherche, découverte et ajout d'un jeu (`searchMetadata`) | Non, mais recommandé | Metascore, bannière, date de sortie, état TBA, `rawgId` |
| IGDB | Complément d'un jeu existant, par une action manuelle (`searchIgdbMetadata`) | Non | Jaquette, bannière et date de sortie quand RAWG ne les a pas, `igdbId` |

Images (phase 10) : la **bannière** est en paysage (`bannerUrl`), la **jaquette** en portrait
(`coverUrl`). RAWG n'a pas d'image en portrait : sa seule image va dans la bannière.

Sans clé ni connexion, l'application reste entièrement utilisable : tout se saisit à la main.
Les durées (Main, Main + Extra, Completionist) se saisissent toujours à la main, avec un lien
vers la recherche du site : voir [HowLongToBeat](#howlongtobeat).

## Erreurs et secrets

- Tout échec devient une `ProviderError` (`src/application/errors/`) dont la nature dit quoi
  faire : `not_configured` (saisir la clé dans Settings), `invalid_credentials` (la
  vérifier), `network_error` (vérifier la connexion), `unexpected_response` (saisir à la main).
  `testProviderConnection` renvoie la même nature, pour les boutons « Test » de la page Settings.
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
- Champs utilisés : `id`, `name`, `released` et `tba` (l'état de sortie proposé : `tba`
  si le jeu est annoncé ou si sa date est à venir, `released` sinon ; la date du jour est celle
  de l'ordinateur), `background_image` (la bannière), `metacritic`, et
  `platforms[].platform.name` pour l'affichage seulement.
- Une réponse 401 ou 403 est une clé refusée (constaté : 401 « The API key is not found »).
- La recherche est approximative : une phrase sans rapport renvoie quand même des jeux (essai
  du 2026-12-12 : 46 806 résultats). `search_exact=true` peut répondre vide, mais classe moins
  bien les vrais jeux (« witcher 3 » met « The Witcher 3: Wild Hunt » en 4ᵉ position) : il n'est
  pas utilisé.
- Les conditions d'utilisation de RAWG demandent de le citer comme source, avec « an active
  hyperlink from every page where the data of RAWG is used » (rawg.io/apidocs, vérifié le
  2026-12-13) : la fiche du jeu et la fenêtre de choix des candidats affichent « Data from
  RAWG », un lien vers `https://rawg.io` ouvert dans le navigateur (`tauri-plugin-opener`).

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
  (`search "<titre>"; fields name, first_release_date, cover.image_id, artworks.image_id,
  screenshots.image_id, platforms.name; limit 10;`).
  Les guillemets et barres obliques inverses du titre deviennent des espaces.
- `first_release_date` est un timestamp Unix en secondes. Jaquette :
  `https://images.igdb.com/igdb/image/upload/t_cover_big/<image_id>.jpg`. Bannière : le premier
  `artworks`, à défaut la première `screenshots`, en
  `https://images.igdb.com/igdb/image/upload/t_screenshot_big/<image_id>.jpg` ; sans l'un ni
  l'autre, pas de bannière.
- IGDB n'a pas de Metascore. Limite : 4 requêtes par seconde ; une recherche n'en fait qu'une,
  plus le jeton s'il faut le renouveler.

## HowLongToBeat

**Non utilisé** (décision du propriétaire, 2026-12-12, phase 05). Le site n'a pas d'API
officielle, et depuis fin 2024 sa recherche interne est protégée par un jeton anti-robots
(`/api/search/site/init`, puis `POST /api/search/site` avec l'en-tête `x-auth-token`, constaté
dans le code du site). Reproduire ce parcours contournerait une protection voulue par le site
et casserait à chacun de ses changements. Les durées se saisissent donc à la main.

Pour les copier plus vite, la fiche d'un jeu offre un lien « Search on HowLongToBeat » à côté
des durées (décision du 2026-12-22, branche `feature/hltb-search-link`). Il ouvre dans le
navigateur par défaut la recherche du site sur le titre tel qu'il est saisi,
`https://howlongtobeat.com/?q=<titre encodé>` ; sans titre, pas de lien. Le site refuse d'être
affiché dans l'application (`x-frame-options: deny`, raison de l'absence de lien décidée le
2026-12-13 en phase 07), mais le navigateur l'affiche normalement. Aucune donnée n'est lue par
l'application : c'est l'utilisateur qui consulte le site.

Durées d'IGDB (`game_time_to_beats`), essayées le 2026-12-22 sur les 77 jeux du classeur Excel,
écartées pour l'instant :
- couverture : 56 des 65 jeux qui ont des durées HLTB, plus 6 que HLTB n'avait pas ;
- trouver le bon jeu demande de choisir, parmi les candidats de la recherche, celui qui a le
  plus de contributions (`count`) : plusieurs entrées portent le même titre ;
- écart médian avec HLTB de 12 à 19 % selon la durée, mais des valeurs absurdes quand peu de
  joueurs ont répondu (Baldur's Gate 3 : 5 650 h en 100 %, durée rapide plus longue que la
  normale pour Rayman Legends).

## Metacritic

**Pas d'API** : Metacritic n'en a pas de publique. Le Metascore vient de RAWG (`metacritic`).
Le lien *Metacritic*, sous le Metascore à côté du titre dans la fiche, ouvre dans le navigateur
la recherche du titre parmi les jeux, `https://www.metacritic.com/search/<titre encodé>/?category=13` (issue
#17) ; aucune donnée n'est lue par l'application. Le champ `metacritic_url` de RAWG n'est pas
utilisé : il n'est que dans le détail d'un jeu, et vide pour 27 des 73 jeux essayés le
2026-12-25.

## Remplissage en masse

« Fill missing metadata » (menu « Manage » de la page Lists, phase 11) réutilise la recherche, sans autre appel : une
recherche par jeu qui a un champ vide à remplir, sur l'API choisie, un jeu après l'autre avec une
pause de 250 ms entre deux recherches (`PAUSE_BETWEEN_SEARCHES_MS`, pour la limite d'IGDB). Le
choix du résultat et les champs remplis suivent
[domain-model.md](../REFERENCE/domain-model.md#remplissage-en-masse).

- Clé absente ou refusée, API injoignable : le traitement s'arrête et l'erreur s'affiche ; les
  jeux déjà complétés le restent.
- Réponse inattendue pour un jeu : ce jeu est en échec dans le bilan (déjà journalisé par le
  fournisseur), le traitement continue. Une valeur refusée par le domaine est journalisée en
  erreur par l'interface, et le traitement continue.
- Les résultats des jeux à choisir restent en mémoire jusqu'à la fin de la file de choix : un
  choix s'applique sans rappeler l'API.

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
