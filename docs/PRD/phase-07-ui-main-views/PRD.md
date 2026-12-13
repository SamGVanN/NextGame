# PRD — Phase 07 : Vues principales

## Objectif

Rendre l'application utilisable au quotidien, avec au moins ce que faisait le classeur Excel :
gérer les deux listes, voir le classement, filtrer, compléter les fiches.

## Dépendances

Phases 05 et 06.

## Périmètre

### Page « Listes »

- Deux colonnes : **Possédés** et **Non possédés**, triées par rang.
- Réordonnancement par glisser-déposer (SortableJS) à l'intérieur d'une liste → `moveGame`.
  Pas de glisser-déposer d'une liste à l'autre : la possession se change dans la fiche.
- Carte de jeu : titre, jaquette, plateforme, statut, Metascore, durée Main + Extra.
- Bouton « Ajouter un jeu ».

### Fiche de jeu (fenêtre modale)

- Tous les champs de [domain-model.md](../../REFERENCE/domain-model.md). Note et temps passé
  mis en avant quand le statut est Terminé ou Abandonné.
- Les listes de choix proposent les valeurs non archivées, plus la valeur archivée déjà
  utilisée par le jeu le cas échéant.
- **Rechercher les métadonnées** : recherche RAWG (ajout d'un jeu, fiche) et complément IGDB à
  la demande. Si la recherche ne désigne pas un jeu d'elle-même (`match` nul), une fenêtre
  liste les candidats et l'utilisateur choisit. Pour un champ déjà rempli, une case à cocher
  permet de le remplacer. Les durées se saisissent à la main (lien possible vers la recherche
  du jeu sur HowLongToBeat).
- Mention de RAWG comme source, avec un lien.
- Suppression d'un jeu avec confirmation.

### Page « Classement »

- Tableau : position, position dans la vue filtrée (si des filtres sont actifs), titre, rang
  manuel, Metascore, durées Main et Main + Extra (les colonnes de l'onglet GamingList de
  l'Excel).
- Filtres : source, statut, état de sortie, plateforme, Metascore minimum et maximum, mode de
  jeu, genre, recherche dans le titre.
- Interrupteur « Afficher les terminés » (désactivé par défaut) : section séparée après les jeux
  classés, sans position.

## Hors périmètre

Gestion des listes paramétrables et des clés d'API (08), sauvegardes depuis l'interface (08),
glisser-déposer entre les deux listes, virtualisation des longues listes.

## Critères d'acceptation

- [x] Glisser un jeu dans une liste met à jour les rangs et le classement immédiatement, et
  l'ordre survit à un redémarrage.
- [x] Passer un jeu en « Terminé » le retire du classement ; l'interrupteur le fait réapparaître
  dans la section des terminés.
- [x] Chaque filtre fonctionne seul et combiné aux autres ; la position dans la vue filtrée est
  correcte.
- [x] L'enrichissement ne remplace jamais un champ rempli sans que sa case soit cochée.
- [x] Une valeur archivée reste affichée sur les jeux qui l'utilisent et n'est plus proposée
  pour les autres.
- [x] Les vérifications à la main (avec une vingtaine de jeux) sont ajoutées à la section
  Phase 07 du [guide de recette](../phase-09-recette/GUIDE.md).
- [x] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Critère « vérifié à la main dans `npm run tauri dev` » remplacé par des scénarios ajoutés au guide de recette de la phase 09 | Le propriétaire fait le moins d'essais manuels possible avant la fin de la phase 08 : ils sont regroupés dans la recette de la phase 09, sur l'application finale. Validé par le propriétaire du projet |
| 2026-12-12 | Fenêtre de choix des candidats quand la recherche n'en désigne pas un seul ; plus de candidats HLTB, durées à la main | Décisions prises pendant la phase 05 (voir son PRD). Validé par le propriétaire du projet |
| 2026-12-13 | **Liens externes** : pas de lien vers la recherche HowLongToBeat (les durées restent saisies à la main). La mention de RAWG est un lien actif vers `https://rawg.io`, ouvert dans le navigateur par défaut grâce à `tauri-plugin-opener`, autorisé pour `rawg.io` seulement. Le plugin passe par un port `LinkOpener` de l'application, branché par la composition root | Les conditions de RAWG exigent « an active hyperlink from every page where the data of RAWG is used », et la fenêtre Tauri n'ouvre pas un lien `target="_blank"`. HLTB refuse d'être affiché dans une iframe (`x-frame-options: deny`) et n'a pas d'API : son lien n'était qu'une option. Validé par le propriétaire du projet |
| 2026-12-13 | **Enregistrement de la fiche** : un bouton « Save » envoie seulement ce qui a changé, dans l'ordre `setOwned`, `setStatus`, `updateGame`. Ce n'est pas atomique : après un échec, le toast s'affiche, la fiche reste ouverte avec la saisie, et un nouvel enregistrement n'envoie que le reste | Chaque use case est déjà atomique et le store relit la base après chaque action : l'écran montre toujours ce qui est enregistré. Validé par le propriétaire du projet |
| 2026-12-13 | **Métadonnées d'un jeu existant** : la recherche RAWG ou IGDB est désactivée tant que la fiche a des modifications non enregistrées. `applyMetadata` enregistre tout de suite | Évite de perdre une saisie non enregistrée. Validé par le propriétaire du projet |
| 2026-12-13 | **Ajout d'un jeu en deux étapes** : un titre, puis « Search RAWG » ou « Enter by hand » ; la fiche s'ouvre ensuite pré-remplie avec le candidat choisi, titre compris | La fiche est vide à ce moment : aucune valeur de l'utilisateur ne peut être écrasée. Validé par le propriétaire du projet |
| 2026-12-13 | **Durées et temps passé** saisis et affichés en heures décimales (`12.5 h`), stockés en minutes, arrondis à la minute | Unité lisible ; le modèle ne change pas. Validé par le propriétaire du projet |
| 2026-12-13 | **Page Lists** : sous chaque colonne, une section repliée « Finished and abandoned » ; ces jeux ne se glissent pas, un clic ouvre leur fiche | Sans elle, un jeu terminé ne serait accessible que depuis le classement. Validé par le propriétaire du projet |
| 2026-12-13 | **Filtres** : ils proposent les valeurs actives et les valeurs archivées encore utilisées par un jeu (marquées « archived ») ; le filtre Source propose aussi « No source » | Pouvoir retrouver les jeux qui gardent une valeur archivée. Validé par le propriétaire du projet |
| 2026-12-13 | **Données de recette** : un fichier de sauvegarde d'une vingtaine de jeux dans `docs/PRD/phase-09-recette/`, à importer en phase 09 | Évite de saisir vingt jeux à la main avant les scénarios. Validé par le propriétaire du projet |
