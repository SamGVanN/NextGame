# Fournisseurs de métadonnées — NextGame

Tous les appels passent par `tauri-plugin-http` (pas de CORS, URLs autorisées dans
`src-tauri/capabilities/`). Chaque réponse est validée avec Zod avant d'être transformée en
objet du domaine. Les règles d'enrichissement (choix du candidat par l'utilisateur, champs vides
seulement) sont dans [domain-model.md](../REFERENCE/domain-model.md#règles-denrichissement-des-métadonnées).

| Fournisseur | Rôle | Obligatoire | Fournit |
|---|---|---|---|
| RAWG | Principal | Non, mais recommandé | Metascore, jaquette, date de sortie, état TBA, `rawgId` |
| IGDB | Complément | Non | Jaquette et date de sortie quand RAWG ne les a pas, `igdbId` |
| HowLongToBeat | Durées | Non | Main, Main + Extra, Completionist |

Sans clé ni connexion, l'application reste entièrement utilisable : tout se saisit à la main.

## RAWG

- Clé gratuite à créer sur https://rawg.io/apidocs, saisie dans les paramètres.
- Recherche : `GET https://api.rawg.io/api/games?key=<clé>&search=<titre>&page_size=10`.
- Détail : `GET https://api.rawg.io/api/games/<id>?key=<clé>`.
- La clé passe **dans l'URL**, pas dans un en-tête.
- Champs utilisés : `id`, `name`, `released`, `tba`, `background_image`, `metacritic`.
- Les conditions d'utilisation de RAWG demandent de le citer comme source, avec un lien :
  à afficher dans l'interface (fiche du jeu ou page « À propos »).

## IGDB

- Demande un **Client ID et un Client Secret Twitch** : application à créer sur
  https://dev.twitch.tv/console. L'utilisateur saisit ses propres identifiants ; aucun secret
  n'est livré dans l'application.
- Jeton : `POST https://id.twitch.tv/oauth2/token?client_id=…&client_secret=…&grant_type=client_credentials`.
  Il expire (environ 60 jours) : le stocker avec sa date d'expiration et le renouveler
  automatiquement quand il expire ou qu'une requête renvoie 401.
- Requêtes : `POST https://api.igdb.com/v4/games` avec les en-têtes `Client-ID` et
  `Authorization: Bearer <jeton>`, corps en syntaxe Apicalypse
  (`search "<titre>"; fields name, first_release_date, cover.image_id; limit 10;`).
- `first_release_date` est un timestamp Unix en secondes. Jaquette :
  `https://images.igdb.com/igdb/image/upload/t_cover_big/<image_id>.jpg`.
- Limite : 4 requêtes par seconde.

## HowLongToBeat

- **Pas d'API officielle.** Le site a une recherche interne dont le format change sans
  préavis ; le classeur Excel passait par un petit serveur Python local pour la même raison.
- L'adaptateur est isolé dans `src/infrastructure/api/hltb/` pour pouvoir être réparé seul.
  Quand il échoue, l'utilisateur voit un message clair (« HowLongToBeat ne répond pas comme
  prévu, saisissez les durées à la main ») et l'erreur est journalisée.
- Les durées arrivent en heures décimales : conversion en minutes entières ; `0` devient `null`.

## Cache

Pas de table de cache séparée : les valeurs récupérées sont enregistrées **sur le jeu**, ce qui
évite de rappeler l'API (comme l'onglet HLTBCache de l'Excel). Un bouton « Rafraîchir » relance
la recherche pour un jeu et affiche, champ par champ, la valeur actuelle et la valeur trouvée :
l'utilisateur coche celles à remplacer.
