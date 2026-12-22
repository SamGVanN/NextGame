# PRD — Phase 11 : Compléter les métadonnées manquantes

## Objectif

Remplir d'un coup les champs vides de tous les jeux depuis RAWG ou IGDB, sans passer par la
fiche de chaque jeu ni par la fenêtre de revue des métadonnées.

Origine : [issue #5](https://github.com/SamGVanN/NextGame/issues/5). Choix du propriétaire du
2026-12-22 : un menu RAWG / IGDB ; une sauvegarde automatique avant le traitement ; les jeux à
plusieurs résultats gardent leurs résultats en mémoire et passent, après la recherche, par une
file de choix jeu par jeu ; plusieurs titres exacts se départagent par l'année de sortie ; une
fenêtre de bilan liste ce qui reste à compléter.

## Dépendances

Phase 10.

## Périmètre

Les règles d'enrichissement restent celles de
[domain-model.md](../../REFERENCE/domain-model.md#règles-denrichissement-des-métadonnées) ; ce
PRD y ajoute le cas du remplissage en masse, décrit d'abord dans `domain-model.md`.

### Règles

- **Champs** : seuls les champs **vides** sont remplis (`pickEnrichment` sans aucun champ à
  remplacer). Rien n'est jamais remplacé ni vidé. Le titre, l'état de sortie, les plateformes,
  sources et genres ne changent pas (règles existantes).
- **Jeux traités** : ceux des deux listes qui ont au moins un champ vide que l'API choisie sait
  remplir. RAWG : Metascore, bannière, date de sortie, `rawgId`. IGDB : jaquette, bannière, date
  de sortie, `igdbId`. Un jeu sans rien à remplir n'appelle pas l'API.
- **Choix du résultat** : pour chaque jeu, une recherche sur son titre, puis
  - s'il a déjà son identifiant pour cette API (`rawgId` / `igdbId`), le résultat qui porte cet
    identifiant ; s'il n'est pas dans les résultats, le jeu est listé dans le bilan ;
  - sinon, le seul résultat dont le titre est exactement le sien (`findExactMatch`) ;
  - sinon, quand plusieurs résultats ont exactement son titre et que le jeu a une date de
    sortie, le seul d'entre eux sorti la même année (assouplissement de la règle du titre exact,
    validé le 2026-12-22, décrit dans `domain-model.md`) ;
  - sinon, s'il y a des résultats, le jeu entre dans la **file de choix** avec ses résultats,
    gardés en mémoire ; sans résultat, il est listé dans le bilan. Aucun « premier résultat »
    n'est pris.
- **File de choix**, après la recherche : un jeu à la fois, avec ses résultats (jaquette, année,
  plateformes, comme la fenêtre de choix de la fiche). « Choose » applique le résultat tout de
  suite, champs vides seulement, sans fenêtre de revue ; « Skip » passe le jeu ; « Stop » arrête
  la file. Raccourcis : `1` à `9` choisissent, `S` passe. Aucun appel d'API : un résultat porte
  toutes ses métadonnées. Les résultats ne sont gardés que jusqu'à la fin de la file (pas en
  base) : relancer le traitement refait les recherches.
- **Ordre et rythme** : un jeu après l'autre, avec une courte pause entre deux recherches
  (IGDB accepte 4 requêtes par seconde).
- **Sauvegarde** : une sauvegarde automatique est faite avant le premier enregistrement, comme
  avant un import ; si elle échoue, rien n'est lancé. Pas de sauvegarde quand aucun jeu n'a de
  champ à remplir.
- **Erreurs** :
  - clé absente ou refusée, API injoignable : le traitement s'arrête, l'erreur s'affiche avec ce
    qu'il faut faire ; les jeux déjà complétés le restent et figurent dans le bilan ;
  - réponse inattendue de l'API ou valeur refusée par le domaine pour un jeu : ce jeu est noté en
    échec dans le bilan, l'erreur est journalisée, et le traitement continue ;
  - toute autre erreur (base de données…) arrête le traitement et s'affiche.
- **Arrêt** : l'utilisateur peut arrêter le traitement ; le jeu en cours se termine, les suivants
  ne sont pas traités, le bilan le dit.

### Code

- **Domaine** : `findCandidateForGame` (résultat par identifiant, sinon titre exact, sinon
  titre exact et année) dans
  `candidateMatch.service.ts` ; `hasFieldToFill` (le jeu a-t-il un champ vide que cette API
  remplit) dans `enrichment.service.ts`. Fonctions pures, testées.
- **Application** : use case `fillMissingMetadata({ provider })`, qui signale sa progression,
  peut être arrêté, et renvoie un bilan (jeux complétés et champs remplis, jeux sans rien de
  nouveau, jeux à choisir avec leurs résultats, jeux passés et pourquoi, échecs, arrêt, erreur
  bloquante, nom de la sauvegarde). Aucun nouvel appel d'API : la recherche existante suffit.
  Un choix de la file passe par `applyMetadata`, sans champ à remplacer.
- **Interface** :
  - Page Lists : un bouton « Fill missing metadata » qui ouvre un menu « From RAWG » / « From
    IGDB ». Pendant le traitement, la progression (« 12 / 80 ») et un bouton « Stop ».
  - File de choix (voir Règles), ouverte après la recherche s'il y a des jeux à choisir.
  - Fenêtre de bilan, après la file : nombre de jeux complétés (choix compris), les jeux à
    compléter à la main avec la raison (aucun résultat, identifiant absent des résultats, passé
    dans la file), les échecs avec ce qu'il faut faire, la sauvegarde faite avant. Un clic sur un jeu ouvre sa
    fiche ; le bilan revient quand la fiche se ferme, jusqu'à ce que l'utilisateur le ferme.
  - Aucun jeu à compléter : un simple message, pas de fenêtre.
  - Le menu de « Got it » et le nouveau menu partagent un composant `MenuButton` (même clavier :
    flèches, Échap, clic à côté).

## Hors périmètre

- Remplacer des valeurs déjà saisies en masse : la fiche reste le seul moyen.
- Enchaîner RAWG puis IGDB en un clic.
- Choisir dans la file pendant que la recherche tourne (écarté par le propriétaire : la file
  s'ouvre après).
- Garder les résultats en base d'un lancement à l'autre.
- Ne traiter que les jeux filtrés ou sélectionnés.
- Un appel d'API par identifiant (détail d'un jeu) : la recherche par titre suffit.
- La simplification de la configuration d'IGDB ([issue #4](https://github.com/SamGVanN/NextGame/issues/4)).

## Critères d'acceptation

- [x] `domain-model.md`, `api-providers.md` et `data-safety.md` décrivent le remplissage en
  masse : règles de choix du résultat, champs vides seulement, sauvegarde avant.
- [x] `findCandidateForGame` et `hasFieldToFill` sont couverts à 100 % par leurs tests
  (identifiant trouvé ou absent des résultats, titre exact unique, plusieurs titres exacts
  départagés ou non par l'année, aucun résultat ; champs propres à chaque API).
- [x] `fillMissingMetadata` remplit les champs vides, ne remplace jamais une valeur, passe les
  jeux sans rien à remplir sans appeler l'API, et classe chaque jeu dans le bon groupe du bilan,
  les jeux à choisir avec leurs résultats (tests du use case).
- [x] File de choix : « Choose » remplit les champs vides du jeu sans appel d'API, « Skip » le
  passe, « Stop » arrête la file, les raccourcis `1`–`9` et `S` marchent ; le bilan compte les
  choix et liste les jeux passés (tests du store et de la page Lists).
- [x] Une sauvegarde automatique précède le premier enregistrement ; aucune n'est faite sans jeu
  à compléter (tests du use case).
- [x] Clé absente, refusée ou API injoignable arrêtent le traitement avec l'erreur, en gardant
  les jeux déjà complétés ; une réponse inattendue ou une valeur refusée pour un jeu le met en
  échec, journalisé, et le traitement continue ; l'arrêt demandé est respecté (tests du use case
  et du store).
- [x] Page Lists : le menu lance le traitement sur l'API choisie, la progression et « Stop »
  s'affichent, puis le bilan ; un clic sur un jeu du bilan ouvre sa fiche et le bilan revient à
  sa fermeture ; le menu de « Got it » fonctionne comme avant (tests de la page Lists).
- [x] Les scénarios de la phase 11 sont écrits, puis joués par le propriétaire (résultat dans le
  `LOG.md`). Le guide de recette qui les contenait a été retiré depuis : voir « Changements de
  périmètre ».
- [x] `npm run check` et `npm run test:coverage` (100 % sur le classement) passent.

## Risques

- **Recherche approximative de RAWG** : un jeu dont le titre saisi diffère de celui de l'API
  (sous-titre, chiffre romain) est passé. C'est voulu : le bilan le liste, la fiche permet de
  choisir.
- **Metascore inconnu** : beaucoup de jeux n'ont pas de Metascore sur RAWG ; ils restent « à
  remplir » et sont recherchés à chaque traitement. Sans conséquence autre que la durée.
- **Durée** : une bibliothèque de plusieurs centaines de jeux prend quelques minutes ; la
  progression et « Stop » sont là pour ça.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-22 | Le guide de recette (`phase-09-recette/GUIDE.md`) est retiré, avec les scénarios R11 qui y avaient été écrits ; leur résultat reste dans le `LOG.md`. Décision du propriétaire. | Le guide ralentissait l'avancement et créait des conflits de fusion. |
| 2026-12-22 | Un résultat dont l'identifiant RAWG ou IGDB est déjà celui d'un autre jeu n'est jamais appliqué. Pris sans demander, il laisse le jeu « à compléter à la main » avec le jeu déjà présent nommé ; dans la file, il est grisé et ne peut pas être choisi ; un jeu dont tous les résultats sont déjà dans la bibliothèque ne passe pas par la file. | Règle d'unicité des identifiants arrivée dans `main` (`fix/duplicate-external-ids`) pendant la phase ; sans elle, le remplissage la contournerait. Comportement choisi par le propriétaire le 2026-12-22. |
