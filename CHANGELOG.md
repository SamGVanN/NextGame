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

Première version publiée de NextGame (les versions 0.1.0 et 0.2.0 n'ont jamais quitté le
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

- Tous les champs d'un jeu : liste, plateforme, source, genres, modes de jeu, statut, Metascore,
  durées HowLongToBeat, note personnelle, temps passé, notes, jaquette, bannière, date de sortie.
- Un lien ouvre la recherche du titre sur HowLongToBeat, pour y relever les durées.
- **Un jeu n'est suivi qu'une fois** : un doublon (même titre, ou même identifiant RAWG ou
  IGDB) est signalé dès la saisie et ne peut pas être enregistré.

### Le classement (page Ranking)

- Un classement unique calculé à partir des deux listes, comme dans l'Excel, avec un podium
  des trois premiers.
- Filtres par source, statut, état de sortie, plateforme, Metascore, mode de jeu, genre et
  titre. Le podium dit quand il ne porte que sur les jeux filtrés.
- **Nouveau** : le tableau se trie par colonne (titre, possession, Metascore, durées) sans
  changer le classement ; un bandeau le signale et ramène à l'ordre du classement. Chaque ligne
  montre sa place dans la vue et sa position dans le classement entier.

### Métadonnées

- Recherche des métadonnées d'un jeu sur RAWG et IGDB. Avant d'appliquer, vous voyez chaque
  champ, sa valeur actuelle et la valeur proposée ; rien n'est remplacé sans votre accord.
- **Nouveau** : les champs vides de toute la bibliothèque se complètent d'un coup depuis RAWG
  ou IGDB (menu *Manage*), après une sauvegarde automatique. Les jeux ambigus vous sont
  présentés un par un, et un bilan liste ceux qui restent à compléter à la main.
- Les clés d'API se saisissent et se testent dans *Settings*.

### Données et sauvegardes

- Export et import de toute la bibliothèque.
- Sauvegarde automatique avant chaque import, restauration ou remplissage en masse ; les 30
  plus récentes se restaurent depuis *Settings*.
- La base est copiée avant chaque mise à jour de sa structure par une nouvelle version.

### Mises à jour

- **Nouveau** : *Settings > About > Check for updates* cherche une version plus récente parmi
  les releases GitHub de NextGame, et l'installe sur demande : sauvegarde automatique de la
  bibliothèque, téléchargement, installation, redémarrage.
- Une case, décochée par défaut, fait cette recherche à chaque démarrage, sans le ralentir.
- Seul un installateur signé pour NextGame, et pour la version annoncée, est accepté.
- Cette version est la première qui sait se mettre à jour : les suivantes s'installeront
  depuis l'application.

### À savoir

- Windows est la plateforme utilisée et vérifiée ; les versions macOS et Linux sont fournies
  sans être vérifiées.
- L'interface est en anglais.
