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

- [ ] Une valeur ajoutée, renommée ou archivée se reflète immédiatement dans les fiches et les
  filtres.
- [ ] Aucun chemin de l'interface ne permet de supprimer une valeur de liste.
- [ ] Un import ou une restauration demande une confirmation et crée une sauvegarde automatique
  au préalable.
- [ ] Un import refusé (fichier invalide) affiche la raison et ne modifie rien.
- [ ] Le bouton « Tester » distingue clé valide, clé invalide et absence de réseau.
- [ ] Les vérifications à la main sont ajoutées à la section Phase 08 du [guide de recette](../phase-09-recette/GUIDE.md), et les
  scénarios de la section Phase 04 sont relus pour coller à l'interface réelle.
- [ ] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Critère « vérifié à la main dans `npm run tauri dev` » remplacé par des scénarios ajoutés au guide de recette de la phase 09 | Le propriétaire fait le moins d'essais manuels possible avant la fin de la phase 08 : ils sont regroupés dans la recette de la phase 09, sur l'application finale. Validé par le propriétaire du projet |
