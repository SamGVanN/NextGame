# PRD — Phase 10 : Bannière, jaquette et champs à compléter

## Objectif

Donner deux images à chaque jeu : une bannière en paysage et une jaquette en portrait. Pouvoir
ajouter un jeu sans plateforme. Voir d'un coup d'œil ce qu'il reste à compléter (plateforme,
source), et choisir la source dès le clic sur « Got it ».

Origine : les Suites du [LOG de la phase 09](../phase-09-recette/LOG.md#suites), périmètre choisi
par le propriétaire le 2026-12-14.

## Dépendances

Phase 09.

## Périmètre

Le modèle de données change d'abord dans [domain-model.md](../../REFERENCE/domain-model.md) ;
ce PRD y renvoie.

### Bannière et jaquette

- **Domaine** : `coverUrl` devient la seule jaquette (portrait) ; nouveau champ
  `bannerUrl: string | null`, la bannière (paysage), format non vérifié comme `coverUrl`. Les
  métadonnées d'une API (`GameMetadata`, `MetadataCandidate`) portent les deux.
  L'enrichissement (`pickEnrichment`) traite `bannerUrl` comme `coverUrl` : rempli s'il est vide,
  remplacé seulement si l'utilisateur coche la ligne.
- **API** :
  - RAWG : `background_image` → `bannerUrl`. RAWG n'a pas d'image en portrait : `coverUrl` reste
    `null`.
  - IGDB : `cover` → `coverUrl` ; le premier `artworks`, à défaut la première `screenshots` →
    `bannerUrl`. Même requête, deux champs de plus.
- **Base** : colonne `banner_url`, d'abord par une migration 3 de développement (voir
  « Migrations : développement puis livraison »). Elle range les valeurs existantes de
  `cover_url` : celles de RAWG (`https://media.rawg.io/…`) passent dans `banner_url`, les autres
  (IGDB, URL saisie à la main) restent dans `cover_url`.
- **Format d'export** : version 2, avec `bannerUrl`. Un fichier de version 1 reste importable :
  il est converti par une fonction testée, avec la même règle que la migration.
- **Interface** :
  - Fiche : la bannière en haut, sur toute la largeur, la jaquette posée dessus. Sans bannière,
    un bandeau uni ; sans jaquette, l'initiale (comme aujourd'hui). Deux champs d'URL dans la
    section des métadonnées.
  - Cartes, podium et choix d'un candidat : la jaquette, à défaut la bannière (recadrée). Le
    cadre du podium passe en portrait.
  - Revue des métadonnées : une ligne par image.

### « Got it » demande la source

- Le bouton « Got it » ouvre un petit menu : les sources actives, puis « No source yet ». Un
  choix fait passer le jeu en tête des possédés (règle de la phase 09, inchangée) **avec** cette
  source, en un seul enregistrement. Échap ou un clic à côté ferme le menu sans rien changer.
- `setOwned` accepte une source facultative, refusée si le jeu ne devient pas possédé, et
  vérifiée comme dans la fiche (une valeur archivée n'est pas proposée).
- Le message de succès nomme la source choisie, ou rappelle qu'il reste à la choisir.

### Plateforme facultative

- **Domaine** : `platformId: string | null`. `assertConsistentSnapshot` ne vérifie la
  plateforme que si elle est renseignée.
- **Base** : dans la même migration 3 de développement, `platform_id` accepte `NULL`
  (reconstruction de la table `games`, voir Risques).
- **Format d'export** : `platformId` peut être `null` en version 2.
- **Interface** : la plateforme n'est plus obligatoire dans la fiche ; la liste (Owned ou wish
  list) le reste à l'ajout. Le filtre Platform de la page Ranking gagne « No platform », comme
  « No source ».

### Signaler ce qui manque

- Fiche : un champ manquant est mis en évidence avec « Not set yet » : la plateforme (tout jeu),
  la source (jeu possédé seulement).
- Carte (pages Lists et podium) : une marque discrète par champ manquant, avec un texte lisible
  par un lecteur d'écran (« No platform », « No source »).

### Migrations : développement puis livraison

Décision du propriétaire (2026-12-14) : l'application livrée part d'une migration 1 qui pose
directement le modèle final, pour un historique de migrations propre.

1. **Développement** : la migration 3 porte les changements. Elle est testée sur une base de la
   migration 2 qui contient des données.
2. **Fusion** : une fois la phase validée et les tests verts, son contenu est fusionné dans la
   migration 1 (`0000_init.sql`, régénérée par drizzle-kit depuis `schema.ts`), puis la migration
   3 est retirée. La migration 2 (valeurs initiales) ne change pas. Un test vérifie que le
   schéma créé par les migrations 1 et 2 fusionnées est identique à celui des anciennes
   migrations 1, 2 et 3.
3. **Données du propriétaire** : sqlx refuse une base dont une migration déjà appliquée a changé
   (somme de contrôle, `VersionMismatch`). La base actuelle (migrations 1 et 2 d'origine) ne
   s'ouvre donc pas avec la nouvelle version. Elle passe par un export : export depuis la version
   installée (format 1), base actuelle mise de côté, nouvelle version installée (base neuve),
   import de l'export (converti en format 2). La règle « une migration livrée n'est jamais
   modifiée » de `migrations.rs` s'applique à partir de cette livraison.

## Hors périmètre

- Ajouter une valeur (plateforme, source, genre) depuis la fiche : reste dans les Suites.
- Choisir une autre image parmi celles d'une API (galerie d'artworks ou de captures).
- Télécharger les images en local : elles restent des URL, affichées en ligne.
- Glisser-déposer d'une liste à l'autre (exclu depuis la phase 07).
- Changement de l'identifiant `com.nextgame.app`.

## Critères d'acceptation

- [x] `domain-model.md` décrit `bannerUrl`, `coverUrl` (jaquette seule) et `platformId`
  facultatif ; `data-safety.md` décrit la version 2 du format et la conversion de la version 1 ;
  `api-providers.md` dit quelle image vient de quelle API.
- [x] Développement : la migration 3, appliquée à une base de la migration 2 qui contient des
  jeux avec genres, range les images selon l'hôte, rend `platform_id` facultatif et **ne perd
  aucune ligne** de `games` ni de `game_genres` (test automatique, clés étrangères actives, dans
  une transaction comme le plugin SQL).
- [x] Livraison : la migration 3 est fusionnée dans la migration 1 ; le schéma créé est
  identique à celui des anciennes migrations 1, 2 et 3 (test automatique) ; il ne reste que deux
  migrations, et `cargo test` passe.
- [x] Un export de version 1 (dont `recette-20-jeux.json`) s'importe : images rangées selon
  l'hôte. Un export de version 2 fait l'aller-retour sans perte, plateforme vide comprise.
- [x] Une recherche RAWG propose une bannière ; une recherche IGDB une jaquette et une bannière
  quand IGDB en a une ; chaque image se remplit si elle est vide et ne se remplace que cochée
  (tests des fournisseurs et de `pickEnrichment`).
- [x] La fiche montre la bannière et la jaquette ; les cartes, le podium et le choix d'un
  candidat montrent la jaquette, ou la bannière à défaut, ou l'initiale (tests des composants).
- [x] « Got it » ouvre le menu des sources actives ; un choix place le jeu en tête des possédés
  avec cette source, en un enregistrement ; fermer le menu ne change rien ; un échec s'affiche
  sans message de succès (tests du use case, du store et de la page Lists).
- [x] Un jeu s'ajoute et s'enregistre sans plateforme ; le filtre « No platform » le trouve
  (tests du domaine, du use case, du filtre et de la page Ranking).
- [x] Plateforme manquante et source manquante (jeu possédé) sont signalées dans la fiche et sur
  les cartes, et nulle part ailleurs (une source vide n'est pas signalée sur un jeu de la liste
  de souhaits).
- [x] Les scénarios de la phase 10 sont écrits dans le [guide de recette](../phase-09-recette/GUIDE.md)
  et joués par le propriétaire sur l'application installée, après le passage de ses vraies
  données par export et import (dossier de données d'origine mis à l'abri avant, empreintes
  notées dans le `LOG.md` ; même nombre de jeux, de genres par jeu et de valeurs de listes
  avant et après). Réduit sur décision du propriétaire : voir « Changements de périmètre ».
- [x] `npm run check`, `npm run test:coverage` (100 % sur le classement) et `cargo test`
  passent.

## Risques

- **Reconstruction de la table `games`** : SQLite ne sait pas rendre une colonne facultative ;
  drizzle-kit génère une copie de la table, puis `DROP TABLE games`. Le plugin SQL (sqlx) active
  les clés étrangères et applique la migration dans une transaction, où
  `PRAGMA foreign_keys=OFF` n'a aucun effet : le `DROP` effacerait en cascade les lignes de
  `game_genres`. La migration générée est donc relue et corrigée à la main (mettre `game_genres`
  de côté, puis la remettre), et le test de la migration reproduit ces conditions. Après la
  fusion dans la migration 1, plus aucune table n'est reconstruite ; la correction ne sert qu'aux
  bases de développement.
- **Base actuelle refusée après la fusion** : lancer la nouvelle version sur une base des
  anciennes migrations échoue au démarrage (message générique d'ouverture impossible). Seul le
  propriétaire a une telle base : il suit le passage par export et import ci-dessus, décrit pas
  à pas dans le guide de recette.
- **Images IGDB** : certains jeux n'ont ni artwork ni capture ; la bannière reste alors vide,
  sans erreur.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-14 | Version de l'application passée de `0.1.0` à `0.2.0` (`package.json`, `tauri.conf.json`, `Cargo.toml` et leurs verrous). Validé par le propriétaire. | La version livrée change le schéma et le format d'export : « About » et le nom de l'installateur doivent la distinguer de la 0.1.0. |
| 2026-12-14 | Recette R10 réduite à ce que le propriétaire a joué sur l'application installée : import de `recette-20-jeux.json` sur la nouvelle migration, ajout d'un jeu sans plateforme ni source, menu des sources de « Got it ». Les autres scénarios R10 et le passage des vraies données ne sont pas joués dans la phase. Validé par le propriétaire. | Le propriétaire juge la phase validée par ces essais et les tests automatiques ; les vraies données restent à l'abri (voir le `LOG.md`). |
