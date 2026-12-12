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

- [ ] Glisser un jeu dans une liste met à jour les rangs et le classement immédiatement, et
  l'ordre survit à un redémarrage.
- [ ] Passer un jeu en « Terminé » le retire du classement ; l'interrupteur le fait réapparaître
  dans la section des terminés.
- [ ] Chaque filtre fonctionne seul et combiné aux autres ; la position dans la vue filtrée est
  correcte.
- [ ] L'enrichissement ne remplace jamais un champ rempli sans que sa case soit cochée.
- [ ] Une valeur archivée reste affichée sur les jeux qui l'utilisent et n'est plus proposée
  pour les autres.
- [ ] Les vérifications à la main (avec une vingtaine de jeux) sont ajoutées à la section
  Phase 07 du [guide de recette](../phase-09-recette/GUIDE.md).
- [ ] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | Critère « vérifié à la main dans `npm run tauri dev` » remplacé par des scénarios ajoutés au guide de recette de la phase 09 | Le propriétaire fait le moins d'essais manuels possible avant la fin de la phase 08 : ils sont regroupés dans la recette de la phase 09, sur l'application finale. Validé par le propriétaire du projet |
| 2026-12-12 | Fenêtre de choix des candidats quand la recherche n'en désigne pas un seul ; plus de candidats HLTB, durées à la main | Décisions prises pendant la phase 05 (voir son PRD). Validé par le propriétaire du projet |
