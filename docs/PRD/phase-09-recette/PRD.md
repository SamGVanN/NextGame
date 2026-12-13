# PRD — Phase 09 : Recette

## Objectif

Vérifier à la main, sur l'application finale installée, tout ce que les tests automatiques ne
peuvent pas prouver : fenêtres et boîtes de dialogue natives, permissions des plugins, appels
réseau réels, comportement après redémarrage. Les phases 04 à 08 ne font pas d'essai manuel :
elles reportent leurs vérifications ici (décision du propriétaire, 2026-12-12).

## Dépendances

Phase 08.

## Périmètre

- Le guide de recette, [GUIDE.md](./GUIDE.md) : un scénario par vérification, avec ses étapes
  et le résultat attendu. Chaque phase 04 à 08 y ajoute ses vérifications manuelles, dans sa
  section, au moment où elle les reporte.
- Construction de l'installateur (`npm run tauri build`) et installation sur la machine du
  propriétaire.
- Déroulement du guide par le propriétaire du projet, sur l'application installée (et dans
  `npm run tauri dev` pour les scénarios qui demandent une version modifiée, signalés dans le
  guide).
- Correction des anomalies trouvées, avec un test automatique qui les reproduit quand c'est
  possible, sur la branche de la phase.

## Hors périmètre

Nouvelles fonctionnalités. Une amélioration souhaitée pendant la recette va dans les Suites du
`LOG.md`.

## Critères d'acceptation

- [x] L'installateur se construit et l'application installée démarre sur une machine sans
  outil de développement lancé.
- [ ] Chaque scénario du guide a été joué ; son résultat (conforme ou anomalie) est dans le
  `LOG.md`.
- [x] Chaque anomalie est corrigée et son scénario rejoué, ou reportée dans les Suites avec
  l'accord du propriétaire.
- [ ] Les données réelles du propriétaire n'ont jamais été modifiées par un scénario qui ne le
  prévoyait pas (scénarios destructifs joués sur une copie, voir le guide).
- [x] `npm run check`, `npm run test:coverage` et `cargo test` passent.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-13 | **Bouton « Got it »** sur chaque carte de la liste de souhaits (classée ou repliée) : il fait passer le jeu dans les possédés sans ouvrir la fiche, avec le message « … moved to the top of Owned. Open it to set its source. ». Le jeu arrive **en tête** des possédés s'il est classable, sans rang sinon, et sans source. La même règle vaut depuis la fiche (`setOwned`, `rankOrder.changeOwned`). Vers la liste de souhaits, rien ne change : fin de liste, depuis la fiche seulement (la source est perdue, ce n'est pas une action d'un clic). Règle dans [domain-model.md](../../REFERENCE/domain-model.md) ; révision notée dans le PRD de la phase 03 | Demandé pendant la recette, à la place d'un glisser-déposer entre les listes (qui reste hors périmètre, voir les Suites du LOG) : acheter un jeu de la liste de souhaits est le changement de liste le plus fréquent, et un jeu acheté est un jeu à jouer bientôt. Validé par le propriétaire du projet |
| 2026-12-13 | **Page « Platforms, sources & genres »** (`/lists/values`) : les listes de valeurs quittent Settings pour leur propre page, ouverte par un bouton de la page Lists, avec un lien « ← Back to Lists » ; « Lists » reste mis en évidence dans la navigation. Settings garde « Access to the APIs », « Data » et « About ». L'éditeur des listes ne change pas. Révision notée dans le PRD de la phase 08 | Demandé pendant la recette : ces valeurs servent à ranger les jeux, pas à régler l'application ; la navigation reste à trois entrées. Validé par le propriétaire du projet |
| 2026-12-13 | **Jaquette de la fiche** : 256 × 160 px au lieu de 96 × 128, et entière (`object-contain`) au lieu de recadrée ; la miniature des cartes ne change pas | Demandé pendant la recette : la jaquette était trop petite, et l'image de RAWG, en paysage, était recadrée dans un cadre portrait. Validé par le propriétaire du projet |
| 2026-12-13 | **Podium** sur la page Ranking, au-dessus des filtres : les 3 premiers de la vue (1ᵉʳ au centre et plus haut, 2ᵉ à gauche, 3ᵉ à droite), avec image, titre, plateforme et Metascore ; il lit la même vue que le tableau, donc suit les filtres et chaque changement ; avec un filtre actif, chaque jeu donne sa position globale ; caché quand aucun jeu n'est classé ou ne correspond ; un clic ouvre la fiche | Demandé pendant la recette, pour mettre le top 3 en avant. Interface seule. Validé par le propriétaire du projet |
| 2026-12-13 | **Règle pour la suite de la recette** : une nouvelle idée va dans les Suites du LOG ; seules les anomalies sont corrigées dans la phase. Une bannière en plus de la jaquette (deux images par jeu) est reportée à une **phase 10** | Chaque ajout relançait un cycle de construction et de rejeu ; la bannière touche le domaine, la base, le format d'export et les API, qui méritent leur propre PRD. Validé par le propriétaire du projet |
