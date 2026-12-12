# Sécurité des données et sauvegardes — NextGame

> Remplace les anciens `data-safety.md` et `data-backup.md`, qui décrivaient trois formats de
> backup incompatibles.

Les données de l'utilisateur sont la seule chose irremplaçable de l'application. Règle
générale : **aucune opération ne doit pouvoir laisser la base à moitié modifiée**, et toute
opération destructive est précédée d'une sauvegarde automatique.

## Emplacements

| Quoi | Où |
|---|---|
| Base SQLite | `nextgame.db`, dans le dossier où le plugin SQL place ses bases (emplacement exact confirmé et documenté en phase 02) |
| Sauvegardes automatiques | `<appDataDir>/backups/` |
| Exports manuels | Fichier choisi par l'utilisateur (boîte de dialogue) |
| Paramètres et clés d'API | `<appDataDir>/settings.json` (plugin Store) |

`<appDataDir>` est le dossier de données de l'application fourni par Tauri
(`%APPDATA%\com.nextgame.app` sous Windows). Rien n'est écrit dans le dossier du dépôt.
Les sauvegardes contiennent des données personnelles : elles ne sont jamais commitées.

## Format de sauvegarde (unique)

```json
{
  "format": "nextgame-backup",
  "version": 1,
  "exportedAt": "2026-12-12T10:00:00.000Z",
  "appVersion": "0.1.0",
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
- Nom des sauvegardes automatiques : `auto_YYYY-MM-DDTHH-mm-ss.json` (heure locale).

### Versions

- `version` augmente à chaque changement du format.
- À l'import : version supérieure à celle que l'app connaît → refus avec un message
  (« Ce fichier vient d'une version plus récente de NextGame ») ; version inférieure → conversion
  par une fonction de migration testée.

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
- chaque application de migration de schéma : copie du fichier `nextgame.db` faite côté Rust,
  avant que le plugin SQL n'ouvre la base.

Rotation : les 30 sauvegardes automatiques les plus récentes sont gardées. Les exports manuels
ne sont jamais supprimés par l'application.

## Opérations multi-lignes

`saveAll` (réordonnancement), `replaceAll` (import) et toute opération qui touche plusieurs
lignes doivent être **atomiques**. Avec `tauri-plugin-sql`, l'atomicité doit être vérifiée par
un test dès la phase 02 (voir le PRD 02) avant d'être considérée comme acquise.

## Clés d'API

Stockées en clair dans `settings.json`, dans le dossier de données de l'utilisateur. Ce n'est
pas un stockage chiffré ; c'est acceptable pour des clés personnelles gratuites. Elles ne sont
jamais écrites dans les logs, les backups ou le dépôt.
