# Plan 14 — Cadrage de la bannière

## Objectif

La bannière de la fiche d'un jeu est recadrée au centre, sans réglage. Le cadre de la fiche est
large et peu haut (environ 5 pour 1) ; une image de RAWG ou d'IGDB, en 16:9 le plus souvent,
n'en montre qu'une bande horizontale, parfois sans le sujet de l'image. L'utilisateur doit
pouvoir choisir la partie de l'image affichée, et retrouver ce choix à la prochaine ouverture,
après un import ou sur une autre machine.

Origine : [issue #15](https://github.com/SamGVanN/NextGame/issues/15), sortie du dernier point
de l'[issue #12](https://github.com/SamGVanN/NextGame/issues/12).

Plan validé par le propriétaire le 2026-12-23 ; le développement viendra plus tard, sur la
branche `plan/14-banner-framing`.

## Exigences livrées

JEU-10.

## Dépendances

Aucune. Le plan 12 (synchronisation) n'a pas commencé : s'il vient après, il part du format de
sauvegarde de version 3 ; sa règle « un champ inconnu d'un format plus ancien est tenu pour
inchangé » couvre déjà le nouveau champ.

## Conception

Le modèle de données change d'abord dans [domain-model.md](../../REFERENCE/domain-model.md) ;
ce plan y renvoie.

### Seulement en hauteur

L'image est toujours plus large, en proportion, que le cadre de la fiche : elle le remplit en
largeur et déborde en hauteur. Seule la position verticale a donc un effet. Pas de réglage
horizontal ni de zoom.

### Domaine

- Nouveau value object `BannerPosition` : entier de 0 à 100, la position verticale en pour cent
  de la partie affichée (0 = haut de l'image, 50 = centre, 100 = bas). Valeur hors bornes ou non
  entière refusée.
- Nouveau champ de `Game` : `bannerPosition: BannerPosition`, obligatoire, **50 par défaut**
  (`createGame()` le met à 50 s'il n'est pas donné).
- **Retour au centre** : quand `bannerUrl` change, `bannerPosition` revient à 50, sauf si le
  même changement donne aussi une position. Une autre image n'a pas le même cadrage. La règle
  est une fonction du domaine, appelée par les trois chemins qui changent la bannière :
  `updateGame` (fiche), `applyMetadata` (revue des métadonnées) et `fillMissingMetadata`
  (remplissage en masse).

### Application

- `updateGameSchema` accepte `bannerPosition` (entier 0 à 100).
- `GameDto`, et les fakes des tests, portent le champ.

### Base

- Migration 3 (`0002_banner_position.sql`, générée par `npm run db:generate` depuis
  `schema.ts`) : `ALTER TABLE games ADD banner_position integer DEFAULT 50 NOT NULL`. Ajout de
  colonne simple, sans reconstruction de la table : chaque jeu existant est à 50.
- Ajoutée à la fin de `src-tauri/src/migrations.rs` (version 3). La copie avant migration
  existe déjà : la base de l'utilisateur est copiée avant que la migration ne s'applique.
- La version 0.3.0 est publiée : les migrations 1 et 2 ne changent pas (pas de fusion comme au
  plan 10).

### Format de sauvegarde

- Version 3 : chaque jeu a `bannerPosition`.
- Conversion de la version 2 : `bannerPosition` vaut 50. Un fichier de version 1 passe par la
  conversion 1 → 2, puis 2 → 3.
- [data-safety.md](../../DEVELOPMENT/data-safety.md) : exemple du format et tableau des
  versions.

### Interface

- **Dans la fiche**, la bannière affiche l'image avec `object-position: 50% <position>%`.
- **Régler à la souris** : on fait glisser la bannière vers le haut ou vers le bas. L'image suit
  le pointeur (tirer vers le bas montre le haut de l'image). Le déplacement en pixels est
  converti en pour cent à partir de la hauteur débordante de l'image (taille naturelle de
  l'image ramenée à la largeur du cadre, moins la hauteur du cadre). Le curseur l'indique
  (`grab`, puis `grabbing`).
- **Régler au clavier** : la bannière est un curseur accessible (`role="slider"`,
  `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow`, libellé « Banner framing ») ; Flèche
  haut et Flèche bas déplacent de 5, Début et Fin vont en haut et en bas.
- **Recentrer** : un bouton « Center » apparaît sur la bannière, au survol ou au focus, quand
  la position n'est pas 50.
- **Enregistrement** : le réglage fait partie de la fiche. *Save* l'enregistre ; *Cancel* ou
  Échap l'abandonnent, comme pour tout autre champ.
- **Changement d'URL dans la fiche** : l'aperçu revient au centre tout de suite, comme le fera
  la règle du domaine à l'enregistrement.
- **Sans bannière** (champ vide ou image qui ne se charge pas) : le bandeau uni ne se règle pas.
- **Ailleurs** (cartes, podium, choix d'un candidat) : rien ne change. La bannière n'y sert
  qu'à défaut de jaquette, recadrée en portrait : la position verticale n'y aurait pas d'effet.

### Documentation

- [domain-model.md](../../REFERENCE/domain-model.md) : champ `bannerPosition`, règle du retour
  au centre.
- [data-safety.md](../../DEVELOPMENT/data-safety.md) : version 3 du format.
- [PRODUCT.md](../../PRODUCT.md) : JEU-10 à ✅.
- [CHANGELOG.md](../../CHANGELOG.md) : la nouveauté sous « Non publié », et le format
  d'export de version 3 sous « À savoir » (une version précédente ne lira pas un export de la
  nouvelle).

## Hors périmètre

- Réglage horizontal, zoom, recadrage libre.
- Choisir une autre image parmi celles d'une API (déjà hors périmètre du plan 10).
- Cadrage de la jaquette.
- Cadrage de la bannière sur les cartes, le podium ou le choix d'un candidat.

## Critères d'acceptation

- [ ] `domain-model.md` décrit `bannerPosition` et le retour au centre ; `data-safety.md` décrit
  la version 3 du format et la conversion de la version 2.
- [ ] Domaine : `BannerPosition` refuse une valeur hors de 0 à 100 ou non entière ; un jeu
  créé sans position est à 50 ; un changement de `bannerUrl` remet la position à 50, sauf si le
  même changement en donne une (tests du domaine).
- [ ] La fiche, la revue des métadonnées et le remplissage en masse appliquent le retour au
  centre (tests des trois use cases).
- [ ] Migration 3, appliquée à une base de la migration 2 qui contient des jeux avec genres :
  aucune ligne perdue dans `games` ni dans `game_genres`, chaque jeu à 50 (test automatique,
  clés étrangères actives, dans une transaction comme le plugin SQL). `migrations.rs` déclare
  la version 3, et `cargo test` passe.
- [ ] Un export de version 2 et un de version 1 s'importent, avec chaque jeu à 50. Un export de
  version 3 fait l'aller-retour sans perte, avec une position différente de 50 (tests).
- [ ] Fiche : faire glisser la bannière, ou utiliser les flèches, change la position ; « Center »
  la remet à 50 ; *Save* l'enregistre ; *Cancel* l'abandonne ; changer l'URL recentre
  l'aperçu ; sans bannière, rien ne se règle (tests des composants).
- [ ] Essai dans `npm run tauri dev` par le propriétaire, avec une vraie bannière : le réglage
  suit la souris, il est gardé à la réouverture de la fiche et après un export puis un import.
- [ ] `npm run check`, `npm run test:coverage` (100 % sur le classement) et `cargo test`
  passent.

## Risques

- **Première migration après une version publiée** : la base de l'utilisateur est modifiée
  dès le lancement. La migration est un simple ajout de colonne avec une valeur par défaut, et la
  copie avant migration existe déjà (`src-tauri/src/pre_migration_backup.rs`). Le test sur une base remplie le vérifie avant
  la livraison.
- **Format de sauvegarde** : une version 0.3.x refuse un export de version 3, avec le message
  existant (« Ce fichier vient d'une version plus récente de NextGame »). Le CHANGELOG le dit.
- **Taille naturelle de l'image** : tant que l'image n'est pas chargée, la hauteur débordante
  est inconnue. Le glisser ne fait rien avant le chargement ; le clavier fonctionne toujours, car
  il ne dépend que du pourcentage.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
