# PRD — Phase 03 : Use cases

## Objectif

Une fonction par action de l'utilisateur, qui valide l'entrée, applique les règles du domaine
et enregistre le résultat via les ports.

## Dépendances

Phase 02.

## Périmètre

### Jeux (`src/application/use-cases/`)

| Use case | Effet |
|---|---|
| `addGame` | Crée le jeu à la fin de sa liste (rang N+1 s'il est classable) |
| `updateGame` | Modifie les champs descriptifs |
| `deleteGame` | Supprime le jeu et renumérote sa liste |
| `moveGame` | Déplace un jeu à une nouvelle position dans sa liste (glisser-déposer) |
| `setOwned` | Change la possession : fin de l'autre liste, `sourceId` vidé si non possédé, deux listes renumérotées |
| `setStatus` | Change le statut : retire ou redonne un rang selon que le statut est classable |
| `getRanking` | Classement ([ranking-rules.md](../../REFERENCE/ranking-rules.md)) ; avec l'option « afficher les terminés », ajoute les jeux terminés et abandonnés dans une section séparée |
| `listGames` | Les deux listes, triées par rang |

### Filtres

`filterGames` (fonction pure de la couche application) : source, statut, état de sortie,
plateforme, Metascore (minimum et maximum), mode de jeu, genre, recherche dans le titre. Pour
chaque jeu, la position dans la vue filtrée est calculée en plus de la position globale.

### Listes paramétrables

`listReferenceItems` (avec ou sans archivés), `addReferenceItem`, `renameReferenceItem`,
`archiveReferenceItem`, `unarchiveReferenceItem`, `reorderReferenceItems`. Pas de suppression.

### Entrées et erreurs

- Chaque use case valide son entrée avec un schéma Zod (`src/application/dto/`).
- Erreurs : `NotFoundError` si l'élément n'existe pas, `ValidationError` si l'entrée est
  invalide ou si un libellé existe déjà dans la liste.
- `src/application/createUseCases.ts` reçoit les ports et renvoie l'ensemble des use cases.
  C'est ce qu'utilisera le point d'assemblage en phase 06.

## Hors périmètre

Sauvegardes (04), métadonnées (05), interface (06+).

## Critères d'acceptation

- [ ] Chaque use case est testé avec des implémentations en mémoire des ports
  (`src/tests/fakes/`), cas nominal et cas d'erreur.
- [ ] Après chaque use case qui touche les rangs, les deux listes sont contiguës (1..N).
- [ ] `setStatus` vers « Terminé » retire le jeu du classement ; le repasser en « À faire » le
  place à la fin de sa liste.
- [ ] `filterGames` est testé pour chaque critère et pour la position dans la vue filtrée.
- [ ] Aucun use case ne supprime un élément de liste paramétrable.
- [ ] `src/application/` n'importe ni `infrastructure/` ni `presentation/`.
- [ ] `npm run check` passe.

## Changements de périmètre

Aucun.
