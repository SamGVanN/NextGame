# Sécurité des données et sauvegardes — NextGame

> Remplace les anciens `data-safety.md` et `data-backup.md`, qui décrivaient trois formats de
> backup incompatibles.

Les données de l'utilisateur sont la seule chose irremplaçable de l'application. Règle
générale : **aucune opération ne doit pouvoir laisser la base à moitié modifiée**, et toute
opération destructive est précédée d'une sauvegarde automatique.

## Emplacements

| Quoi | Où |
|---|---|
| Base SQLite | `<appConfigDir>/nextgame.db` : sous Windows `%APPDATA%\com.nextgame.app\nextgame.db` (constaté le 2026-12-12 avec `npm run tauri dev`) |
| Sauvegardes automatiques | `<appDataDir>/backups/` |
| Exports manuels | Fichier choisi par l'utilisateur (boîte de dialogue) |
| Paramètres : clés d'API, recherche de mises à jour au démarrage | `<appDataDir>/settings.json` (plugin Store) |

`<appDataDir>` est le dossier de données de l'application fourni par Tauri
(`%APPDATA%\com.nextgame.app` sous Windows). La base, elle, est dans `<appConfigDir>` : le
plugin SQL résout `sqlite:nextgame.db` avec `app_config_dir()` (code de `tauri-plugin-sql`
2.7.0, `wrapper.rs`). Sous Windows et macOS, les deux dossiers sont le même ; sous Linux, ils
diffèrent (`~/.config/com.nextgame.app` pour la base, `~/.local/share/com.nextgame.app` pour
les sauvegardes). Rien n'est écrit dans le dossier du dépôt.
Les sauvegardes contiennent des données personnelles : elles ne sont jamais commitées.

## Format de sauvegarde (unique)

```json
{
  "format": "nextgame-backup",
  "version": 2,
  "exportedAt": "2026-12-12T10:00:00.000Z",
  "appVersion": "0.2.0",
  "data": {
    "platforms": [],
    "sources": [],
    "genres": [],
    "games": []
  }
}
```

- `data` contient **toutes** les tables, listes paramétrables comprises (archivées incluses) :
  les jeux y font référence par identifiant.
- Les objets suivent [domain-model.md](../REFERENCE/domain-model.md). Dates en ISO 8601.
- Nom des sauvegardes automatiques : `auto_YYYY-MM-DDTHH-mm-ss.json` (heure locale). Une
  sauvegarde n'est jamais écrasée : si le nom existe déjà (deux remplacements dans la même
  seconde), l'écriture échoue et l'import ou la restauration s'arrête sans rien modifier.
- Les clés d'API et les paramètres ne sont jamais dans une sauvegarde.

### Versions

- `version` augmente à chaque changement du format.
- À l'import : version supérieure à celle que l'app connaît → refus avec un message
  (« Ce fichier vient d'une version plus récente de NextGame ») ; version inférieure → conversion
  par une fonction de migration testée.

| Version | Depuis | Changement | Conversion depuis la version précédente |
|---|---|---|---|
| 1 | phase 04 | Format d'origine | — |
| 2 | phase 10 | Champ `bannerUrl` ; `platformId` peut être `null` | Un `coverUrl` qui commence par `https://media.rawg.io/` passe dans `bannerUrl` (le `coverUrl` devient `null`) ; sinon `bannerUrl` vaut `null` |

## Import et restauration

1. Lire le fichier et le valider entièrement avec Zod. **Une seule erreur → refus complet**,
   avec un message qui dit quel élément pose problème. Jamais d'import partiel.
2. Recréer les objets du domaine via les factories (les invariants sont revérifiés).
3. Créer une sauvegarde automatique de l'état actuel. Si elle échoue, l'import s'arrête.
4. Remplacer toutes les données **dans une seule transaction** (`replaceAll`). En cas d'échec,
   rien n'est modifié et l'utilisateur en est informé.

## Sauvegardes automatiques

Créées avant :

- chaque import ou restauration ;
- chaque remplissage en masse des métadonnées (« Fill missing metadata », phase 11), quand au
  moins un jeu a un champ à remplir. Si la sauvegarde échoue, rien n'est recherché ni modifié.
  Le traitement enregistre ensuite les jeux un par un, sans transaction d'ensemble : il ne fait
  que remplir des champs vides, et un arrêt en cours de route laisse chaque jeu entier ;
- chaque installation d'une nouvelle version depuis *Settings > About* (plan 13). Si la
  sauvegarde échoue, rien n'est téléchargé ni installé ;
- chaque application de migration de schéma : copie de `nextgame.db` faite côté Rust,
  avant que le plugin SQL n'ouvre la base.

Rotation : les 30 sauvegardes automatiques les plus récentes sont gardées. Elle ne touche que
les fichiers dont le nom suit exactement `auto_YYYY-MM-DDTHH-mm-ss.json`. Les exports manuels
ne sont jamais supprimés par l'application, même rangés dans `backups/`.

### Copie avant migration

- Au démarrage, avant de créer la fenêtre (`"create": false` dans `tauri.conf.json`), Rust
  compare la plus haute migration appliquée (`_sqlx_migrations`) à la dernière embarquée. S'il
  en manque, la base est copiée avec `VACUUM INTO` (copie cohérente, même après un crash).
- Nom : `pre-migration_YYYY-MM-DDTHH-mm-ss_vN.db` dans `<appDataDir>/backups/`, où `N` est la
  version de la base copiée. Ces copies ne sont ni listées ni supprimées par l'application.
- Si la copie échoue, une boîte de dialogue donne la cause et l'application se ferme **sans
  ouvrir la base**, qui reste intacte.
- Pas de base (premier lancement) ou base à jour : aucune copie.

Restaurer une copie à la main : fermer NextGame, mettre de côté `nextgame.db`, copier
`pre-migration_….db` à sa place sous le nom `nextgame.db` (dossier en tête de ce document),
puis relancer. Une version de NextGame qui attend des migrations plus récentes les appliquera
de nouveau, après une nouvelle copie.

## Opérations multi-lignes

`saveAll` (réordonnancement), `replaceAll` (import) et toute opération qui touche plusieurs
lignes doivent être **atomiques**. Avec `tauri-plugin-sql`, l'atomicité doit être vérifiée par
un test dès la phase 02 (voir le [plan 02](../PLANS/02-persistence/PLAN.md)) avant d'être considérée comme acquise.

## Clés d'API

Stockées en clair dans `settings.json`, dans le dossier de données de l'utilisateur, sous la
clé `apiAccess` : clé RAWG, Client ID et Client Secret IGDB, et le dernier jeton IGDB avec sa
date d'expiration. Ce n'est pas un stockage chiffré ; c'est acceptable pour des clés
personnelles gratuites. Elles ne sont jamais écrites dans les logs, les messages d'erreur, les
backups ou le dépôt (voir [api-providers.md](./api-providers.md#erreurs-et-secrets)).

Le fichier est vérifié à la lecture : s'il est abîmé, l'erreur nomme les champs en cause (jamais
leurs valeurs) et demande de ressaisir les clés ; les enregistrer remplace le fichier.

## Préférence de mise à jour

Dans le même `settings.json`, sous la clé `updates` : `{ "checkAtStartup": false }` tant que
l'utilisateur n'a pas coché « Check for updates when NextGame starts ». Clé absente : la
recherche au démarrage est désactivée. Les deux clés sont lues séparément : une clé `updates`
abîmée ne rend pas les clés d'API illisibles, et inversement ; cocher ou décocher la case
remplace la valeur abîmée. Les deux dépôts partagent le même objet Store, pour qu'aucun
n'écrase la clé de l'autre en enregistrant. Jamais dans une sauvegarde.
