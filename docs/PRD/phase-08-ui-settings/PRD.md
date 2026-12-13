# PRD — Phase 08 : Paramètres

## Objectif

Tout ce qui se règle une fois : listes paramétrables, accès aux API, sauvegardes.

## Dépendances

Phases 04, 05 et 07.

## Périmètre

Page « Paramètres » avec quatre sections.

### Listes

Pour Plateformes, Sources et Genres : ajouter, renommer, archiver, désarchiver, changer l'ordre.
Les valeurs archivées sont affichées à part. **Aucun bouton de suppression.**

### Accès aux API

- Clé RAWG ; Client ID et Client Secret IGDB (avec un lien vers la console Twitch).
- Bouton « Tester » par fournisseur, qui affiche le résultat.
- Mention claire : les clés sont stockées en clair dans le dossier de l'application.

### Données

- Exporter : choix du fichier avec une boîte de dialogue native.
- Importer : avertissement explicite (« toutes les données actuelles seront remplacées ; une
  sauvegarde automatique sera faite avant »), puis choix du fichier.
- Liste des sauvegardes automatiques (date, nombre de jeux, taille) avec « Restaurer ».

### À propos

Version de l'application, mention et lien RAWG.

## Hors périmètre

Thème sombre, langues, statistiques, synchronisation cloud, import du classeur Excel.

## Critères d'acceptation

- [x] Une valeur ajoutée, renommée ou archivée se reflète immédiatement dans les fiches et les
  filtres.
- [x] Aucun chemin de l'interface ne permet de supprimer une valeur de liste.
- [x] Un import ou une restauration demande une confirmation et crée une sauvegarde automatique
  au préalable.
- [x] Un import refusé (fichier invalide) affiche la raison et ne modifie rien.
- [x] Le bouton « Tester » distingue clé valide, clé invalide et absence de réseau.
- [x] Les vérifications à la main sont ajoutées à la section Phase 08 du [guide de recette](../phase-09-recette/GUIDE.md), et les
  scénarios de la section Phase 04 sont relus pour coller à l'interface réelle.
- [x] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Critère « vérifié à la main dans `npm run tauri dev` » remplacé par des scénarios ajoutés au guide de recette de la phase 09 | Le propriétaire fait le moins d'essais manuels possible avant la fin de la phase 08 : ils sont regroupés dans la recette de la phase 09, sur l'application finale. Validé par le propriétaire du projet |
| 2026-12-13 | **Ordre des listes** : glisser-déposer des valeurs actives, avec l'action `sortable` de la page Lists. Les valeurs archivées gardent leur ordre, après les actives | Même geste que pour les jeux, action déjà testée. Validé par le propriétaire du projet |
| 2026-12-13 | **Bouton « Test »** : il vérifie les valeurs enregistrées. Il est désactivé, avec « Save first », tant que le formulaire a des modifications non enregistrées | Même logique que la recherche de métadonnées dans une fiche modifiée (phase 07). Validé par le propriétaire du projet |
| 2026-12-13 | **Liens externes** : la console Twitch (`https://dev.twitch.tv/console`) et un lien « Get a key » vers `https://rawg.io/apidocs`, ouverts par `tauri-plugin-opener` et ajoutés à sa portée | Le PRD demande le lien vers la console Twitch ; le lien RAWG est celui que cite déjà le message « clé absente ». Validé par le propriétaire du projet |
| 2026-12-13 | **Mention de stockage** : elle donne le vrai chemin du dossier des paramètres, lu par la composition root (`appDataDir()`) | Plus utile qu'un texte vague pour retrouver le fichier. Validé par le propriétaire du projet |
| 2026-12-13 | **Fichier refusé** : un import refusé, une sauvegarde illisible à la restauration ou un fichier de paramètres abîmé ont leur propre message (ce qui se passe, quoi faire, la raison). Ils sont journalisés en `info` : l'erreur est prévue et l'utilisateur sait quoi faire. Toute autre `ValidationError` reste journalisée en `error` | Le message générique « This change was refused » ne parle pas d'un fichier. Validé par le propriétaire du projet |
| 2026-12-13 | **Révisé en phase 09** : les listes de valeurs quittent la page Settings pour une page à part, « Platforms, sources & genres » (`/lists/values`), ouverte depuis la page Lists. Settings garde l'accès aux API, les données et About. Détails dans le PRD de la [phase 09](../phase-09-recette/PRD.md#changements-de-périmètre) | Ces valeurs servent à ranger les jeux, pas à régler l'application : elles vont là où on en a besoin. Validé par le propriétaire du projet |
