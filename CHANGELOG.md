# Journal des versions

Ce que chaque version de NextGame change pour ses utilisateurs. Le texte d'une version est
repris tel quel dans sa release GitHub, et le workflow de release s'arrête s'il manque.

Règles (détail dans le skill [update-changelog](.claude/skills/update-changelog/SKILL.md)) :

- tout changement visible par l'utilisateur ajoute ou modifie une ligne sous « Non publié »,
  dans la même branche que le changement ;
- on écrit pour l'utilisateur : ce qu'il voit ou peut faire, pas le code ni les tests ;
- à la préparation d'une version, « Non publié » devient `## v<version>` et une section
  « Non publié » vide est remise en tête (skill
  [prepare-release](.claude/skills/prepare-release/SKILL.md)).

## Non publié

### Nouveautés

- **Nouveau** : le Metascore s'affiche en grand à côté du titre, dans la fiche d'un jeu, en
  vert, jaune ou rouge selon la note. Un clic dessus cherche le jeu sur Metacritic, dans le
  navigateur, pour lire les critiques.

### Améliorations

- Dans la fiche d'un jeu, *Your verdict* regroupe la note, le temps passé et les notes, en bas
  de la fiche ; pour un jeu terminé ou abandonné, tout le groupe remonte juste sous la bannière
  et le titre.
- La section *Metadata* de la fiche devient *External data* : identifiants RAWG et IGDB, URLs
  des images et recherches RAWG et IGDB. La saisie du Metascore passe dans la section *Game*.
- Un jeu cherché sur RAWG dont la date de sortie est à venir est proposé en *TBA*, et un jeu
  déjà sorti en *Released*. Un état déjà choisi (*Early Access*, *Demo*…) ne change que si sa
  case est cochée.

## v0.4.0 — 2026-12-24

### Nouveautés

- **Nouveau** : dans les filtres du classement, la case *Show owned only* ne garde que les
  jeux possédés et écarte la liste de souhaits.

### Améliorations

- Dans les filtres du classement, *Platform* passe en premier, avant *Source*.
- La fiche d'un jeu est plus lisible : les titres de section (*Game*, *Your verdict*,
  *Durations*, *Metadata*) ressortent mieux, et un trait sépare chaque section.
- En haut de la fiche, la jaquette descend un peu sur la bannière et seul le titre est à côté
  d'elle, à mi-hauteur. En dessous, *List*, *Platform*, *Source* et *Status* tiennent sur une
  seule ligne, dans cet ordre.
- Les listes à choix multiples (*Genres* et *Game modes* dans la fiche, les filtres du
  classement) affichent les valeurs choisies au lieu de leur nombre, en entier au survol.
  Ouvertes, elles passent par-dessus la page sans décaler les autres champs, se referment d'un
  clic ailleurs ou avec Échap, et un champ de recherche en haut ne garde que les choix qui
  contiennent le texte tapé (« rp » trouve *RPG*), sans tenir compte des majuscules ni des
  accents.

## v0.3.1 — 2026-12-23

### Nouveautés

- **Nouveau** : sur la page *Lists*, un clic sur le numéro d'un jeu permet de taper son
  nouveau rang (Entrée ou clic ailleurs pour valider, Échap pour annuler). Les autres jeux se
  décalent comme avec le glisser-déposer : plus besoin de faire glisser un jeu tout le long
  d'une longue liste. Un rang au-delà de la fin de la liste met le jeu en dernier.

## v0.3.0 — 2026-12-23

Première version publiée de NextGame (les versions précédentes n'ont jamais quitté le
brouillon). NextGame remplace un classeur Excel de backlog de jeux vidéo et répond à une
question : **à quoi jouer ensuite ?** Tout reste sur votre ordinateur, sans compte ni cloud.

### Les deux listes (page Lists)

- Jeux **possédés** et **liste de souhaits**, chacune dans l'ordre de priorité que vous
  choisissez par glisser-déposer ; une poignée montre les cartes qu'on peut déplacer.
- Les jeux terminés ou abandonnés sortent du classement et restent consultables, repliés sous
  leur liste.
- Un jeu de la liste de souhaits acheté passe dans les possédés en une action, avec sa source.
- Recherche dans les titres des deux listes (majuscules et accents ignorés), et ajout direct
  d'un titre introuvable. Un nouveau jeu arrive en tête de la liste de souhaits.
- La recherche et « Add a game » sont réunis au centre ; la maintenance (plateformes, sources
  et genres, remplissage des métadonnées) est dans le menu **Manage**.

### La fiche d'un jeu

- Un jeu s'ajoute à partir de son titre, cherché sur RAWG pour remplir ses informations ou
  gardé tel quel. Seul le titre est obligatoire : le reste se complète plus tard, et la fiche
  signale une plateforme manquante, ou la source manquante d'un jeu possédé.
- Tous les champs d'un jeu : liste, plateforme, source, genres, modes de jeu, statut, Metascore,
  durées HowLongToBeat, note personnelle, temps passé, notes, jaquette, bannière, date de sortie.
- Un jeu se supprime depuis sa fiche, après confirmation.
- Un lien ouvre la recherche du titre sur HowLongToBeat, pour y relever les durées.
- **Un jeu n'est suivi qu'une fois** : un doublon (même titre, ou même identifiant RAWG ou
  IGDB) est signalé dès la saisie et ne peut pas être enregistré.

### Le classement (page Ranking)

- Un classement unique calculé à partir des deux listes, comme dans l'Excel, avec un podium
  des trois premiers.
- Filtres par source, statut, état de sortie, plateforme, Metascore, mode de jeu, genre et
  titre. Le podium dit quand il ne porte que sur les jeux filtrés.
- Le tableau se trie par colonne (titre, possession, Metascore, durées) sans
  changer le classement ; un bandeau le signale et ramène à l'ordre du classement. Chaque ligne
  montre sa place dans la vue et sa position dans le classement entier.

### Métadonnées

- Recherche des métadonnées d'un jeu sur RAWG et IGDB. Avant d'appliquer, vous voyez chaque
  champ, sa valeur actuelle et la valeur proposée ; rien n'est remplacé sans votre accord.
- Les champs vides de toute la bibliothèque se complètent d'un coup depuis RAWG
  ou IGDB (menu *Manage*), après une sauvegarde automatique. Les jeux ambigus vous sont
  présentés un par un, et un bilan liste ceux qui restent à compléter à la main. Un résultat
  qui est déjà un autre jeu de la bibliothèque n'est jamais proposé : le jeu reste à compléter
  à la main, et le bilan nomme le jeu qui a ce résultat.
- Les clés d'API se saisissent et se testent dans *Settings*. Sans elles, ou sans Internet,
  tout le reste de l'application fonctionne : les informations se saisissent à la main.

### Plateformes, sources et genres

- Trois listes de valeurs à vous, livrées avec celles du classeur Excel : une valeur s'ajoute,
  se renomme (pour tous les jeux qui l'utilisent) et se range par glisser-déposer.
- Une valeur ne se supprime jamais : elle s'archive, n'est plus proposée pour un nouveau choix
  et reste sur les jeux qui l'utilisent.

### Données et sauvegardes

- Export et import de toute la bibliothèque. Un export d'une version plus ancienne de NextGame
  reste importable.
- Sauvegarde automatique avant chaque import, restauration ou remplissage en masse ; les 30
  plus récentes se restaurent depuis *Settings*.
- La base est copiée avant chaque mise à jour de sa structure par une nouvelle version.

### Mises à jour

- *Settings > About > Check for updates* cherche une version plus récente parmi
  les releases GitHub de NextGame, et l'installe sur demande : sauvegarde automatique de la
  bibliothèque, téléchargement, installation, redémarrage.
- Une case, décochée par défaut, fait cette recherche à chaque démarrage, sans le ralentir.
- Seul un installateur signé pour NextGame, et pour la version annoncée, est accepté.
- Cette version est la première qui sait se mettre à jour : les suivantes s'installeront
  depuis l'application.

### À savoir

- NextGame est vérifié sous Windows (installateur `-setup.exe`) et sous Linux avec l'AppImage
  (Fedora 45, Wayland, sans réglage particulier). Les paquets `.deb` et `.rpm` et les versions
  macOS sont fournis sans être vérifiés.
- L'interface est en anglais.
