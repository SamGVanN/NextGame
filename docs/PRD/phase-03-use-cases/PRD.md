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

- [x] Chaque use case est testé avec des implémentations en mémoire des ports
  (`src/tests/fakes/`), cas nominal et cas d'erreur.
- [x] Après chaque use case qui touche les rangs, les deux listes sont contiguës (1..N).
- [x] `setStatus` vers « Terminé » retire le jeu du classement ; le repasser en « À faire » le
  place à la fin de sa liste.
- [x] `filterGames` est testé pour chaque critère et pour la position dans la vue filtrée.
- [x] Aucun use case ne supprime un élément de liste paramétrable.
- [x] `src/application/` n'importe ni `infrastructure/` ni `presentation/`.
- [x] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | `saveAll` (atomique) ajouté au port `ReferenceListRepository` et à `SqliteReferenceListRepository`, utilisé par `reorderReferenceItems` | Sans lui, un échec au milieu d'un réordonnancement laisse des `sortOrder` en double (suite du LOG 01). Validé par le propriétaire du projet |
| 2026-12-12 | `deleteGame` enchaîne `delete` puis `saveAll` sans transaction commune | Si le second appel échoue, l'erreur remonte et le trou laissé dans la liste est réparé par la renumérotation suivante (`rankOrder` repart de l'ordre existant). Validé par le propriétaire du projet |
| 2026-12-12 | `addGame` et `updateGame` lèvent une `NotFoundError` pour une plateforme, une source ou un genre inexistant, et une `ValidationError` pour une entrée archivée que le jeu n'utilisait pas déjà | Message clair au lieu de l'erreur de clé étrangère (qui contient les données) ; règle d'archivage de domain-model.md. Validé par le propriétaire du projet |
| 2026-12-12 | `createUseCases` reçoit aussi l'horloge (`now`) et le générateur d'identifiants (`newId`) | Tests déterministes ; la phase 06 passe `() => new Date()` et `crypto.randomUUID`. Validé par le propriétaire du projet |
| 2026-12-12 | Filtres : plusieurs valeurs par critère (OU dans un critère, ET entre critères, liste vide = pas de filtre) ; genre et mode : au moins une des valeurs ; source : une valeur « sans source » (`null`) en plus des entrées ; Metascore : un jeu sans Metascore est exclu dès qu'une borne est posée ; titre : sous-chaîne sans tenir compte de la casse ni des accents | Le PRD ne précisait pas ces comportements. Validé par le propriétaire du projet |
| 2026-12-12 | `getRanking({ showFinished })` renvoie `{ ranked, finished }` (terminés et abandonnés triés par titre) ; `listGames()` renvoie pour chaque liste `{ ranked, unranked }` ; `filterGames` prend la sortie de `getRanking`, et seuls les jeux classés ont une position filtrée | Formes de sortie que la phase 07 utilisera. Validé par le propriétaire du projet |
| 2026-12-12 | `updateGame` est une modification partielle de tous les champs sauf `id`, `owned`, `manualRank`, `status`, `createdAt` (use cases dédiés) ; le jeu est recréé par `createGame` | Toutes les règles sont revérifiées ; servira aussi à l'enrichissement (phase 05). Validé par le propriétaire du projet |
| 2026-12-12 | Les erreurs SQL (`DrizzleQueryError`) remontent telles quelles | Les afficher sans les données relève de la phase 06 (suite du LOG 02). Validé par le propriétaire du projet |
| 2026-12-13 | **Révisé en phase 09** : `setOwned` place un jeu classable qui passe dans les possédés **en tête** de la liste, et non plus à la fin ; vers la liste de souhaits, il reste à la fin. Règle dans [domain-model.md](../../REFERENCE/domain-model.md), raison et détails dans le PRD de la [phase 09](../phase-09-recette/PRD.md#changements-de-périmètre) | Un jeu qu'on vient d'acheter est un jeu à jouer bientôt. Validé par le propriétaire du projet |
