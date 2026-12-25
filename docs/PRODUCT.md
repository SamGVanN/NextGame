# NextGame — Exigences produit

> **Ce document dit ce que NextGame fait et doit faire, pas comment.** Il est la seule liste
> des fonctionnalités du produit. Le comment est ailleurs : les règles exactes dans
> [REFERENCE/](./REFERENCE/) (modèle de données, classement, architecture), la construction
> d'un changement dans un [plan](./PLANS/README.md).
>
> Tout changement de comportement du produit met ce document à jour, dans la même branche :
> une exigence ajoutée, modifiée ou passée à ✅. Une exigence ne passe à ✅ qu'une fois
> vérifiée dans le code ou l'application.

## Pourquoi

NextGame remplace un classeur Excel (« Gaming list.xlsm ») qui gérait un backlog de jeux vidéo :
deux listes (possédés, non possédés) classées à la main, un classement final calculé, des
filtres, des métadonnées récupérées par Power Query (Metascore via RAWG, durées via
HowLongToBeat) et une liste des jeux terminés avec une note personnelle.

L'Excel était fragile (formules, requêtes locales, saisie libre incohérente). NextGame garde le
même fonctionnement, mais dans une application de bureau fiable, et répond à une question :
**à quoi jouer ensuite ?**

## Pour qui

Une personne qui gère seule son backlog de jeux, sur son ordinateur. C'est un projet personnel :
un seul utilisateur, pas de compte, pas de partage.

## Principes

> « Aussi simple que possible, mais prêt à évoluer. »

- **Local et hors ligne d'abord** : pas de compte, pas de cloud, pas de télémétrie. Seuls les
  appels de métadonnées et la recherche de mises à jour vont sur Internet, à la demande de
  l'utilisateur ou parce qu'il l'a activée.
- **Les données de l'utilisateur sont irremplaçables** : aucune opération ne laisse la
  bibliothèque à moitié modifiée, et toute opération qui remplace des données en masse est
  précédée d'une sauvegarde automatique.
- **Le classement est juste, toujours** : il reprend exactement le calcul de l'Excel.
- **L'utilisateur garde la main** : rien n'est choisi ou remplacé à sa place quand il y a un
  doute, et aucune erreur n'est cachée ; un message dit quoi faire.
- **Léger et maintenable** : pas d'architecture d'entreprise ni d'optimisation prématurée.

## Statuts

| Statut | Sens |
|---|---|
| ✅ | Livré et vérifié |
| ⏳ | Voulu par le propriétaire, pas encore livré ; le lien mène à son plan quand il y en a un |

Une idée que le propriétaire n'a pas encore retenue n'est pas une exigence : elle va dans
[Idées à trier](#idées-à-trier).

## Où trouver quoi

| Page | Ce qu'on y fait | Exigences |
|---|---|---|
| **Lists** (page d'accueil) | Ranger les deux listes, chercher, ajouter un jeu, ouvrir une fiche, compléter les métadonnées en masse | LST, JEU, MET-05 à MET-07 |
| **Platforms, sources & genres** (depuis Lists) | Gérer les listes de valeurs | VAL |
| **Ranking** | Voir le classement, le podium, filtrer, trier | CLS, FLT |
| **Settings** | Accès aux API, export, import et sauvegardes, version et mises à jour | MET-08, DON, APP-05, APP-08 à APP-10 |
| Fiche d'un jeu (fenêtre, depuis Lists et Ranking) | Voir et modifier un jeu, chercher ses métadonnées, le supprimer | JEU, MET-01 à MET-04 |

---

## LST — Les deux listes

| ID | Exigence | Statut |
|---|---|---|
| LST-01 | La bibliothèque a deux listes : les jeux **possédés** et la **liste de souhaits**. Chaque jeu est dans l'une ou l'autre. | ✅ |
| LST-02 | Chaque liste a son ordre de priorité, choisi par l'utilisateur : il change le rang d'un jeu en le glissant à une autre place de sa liste, ou en tapant son nouveau rang sur sa carte (clic sur le numéro ; au-delà de la fin de la liste, le jeu passe en dernier). Les autres jeux se décalent d'un rang. Un jeu ne se glisse pas d'une liste à l'autre. Origine du rang tapé : [issue #10](https://github.com/SamGVanN/NextGame/issues/10). | ✅ |
| LST-03 | Les jeux terminés ou abandonnés sortent de l'ordre de leur liste et restent consultables, repliés sous la liste. Les règles de placement (ajout, changement de statut ou de liste) sont dans [domain-model.md](./REFERENCE/domain-model.md#statut-et-classement). | ✅ |
| LST-04 | Un jeu de la liste de souhaits qu'on vient d'acheter passe dans les possédés **en une action**, depuis sa carte, avec sa source choisie au même moment (ou aucune). Il arrive en tête des possédés, et un message le confirme. | ✅ |
| LST-05 | Chaque jeu se montre sous forme de carte : jaquette (ou bannière à défaut, ou l'initiale du titre), titre, plateforme, statut, Metascore et durée « Main + Extra ». Une plateforme manquante, ou la source manquante d'un jeu possédé, est signalée sur la carte. | ✅ |
| LST-06 | Une recherche dans les titres des deux listes, sans tenir compte des majuscules ni des accents, ne garde que les jeux qui correspondent, terminés compris. Pendant la recherche, le changement d'ordre est désactivé, et l'interface le dit. Échap efface la recherche. | ✅ |
| LST-07 | Un titre cherché qui ne correspond à aucun jeu peut être ajouté directement, avec ce titre. | ✅ |
| LST-08 | Un clic sur une carte ouvre la fiche du jeu. | ✅ |

## JEU — Ajouter et modifier un jeu

| ID | Exigence | Statut |
|---|---|---|
| JEU-01 | Un jeu s'ajoute à partir de son titre, cherché sur RAWG (pour remplir ses métadonnées) ou gardé tel quel ; la fiche du nouveau jeu s'ouvre ensuite, pré-remplie. Par défaut, il va **en tête de la liste de souhaits**. | ✅ |
| JEU-02 | Un jeu n'est suivi qu'une fois dans la bibliothèque (même titre, majuscules, accents et ponctuation ignorés, ou même identifiant RAWG ou IGDB ; règle exacte dans [domain-model.md](./REFERENCE/domain-model.md#unicité-dun-jeu)). Un doublon est signalé dès la saisie, avec ce qu'il faut faire, et ne peut pas être enregistré. | ✅ |
| JEU-03 | La fiche montre et modifie tous les champs d'un jeu ([domain-model.md](./REFERENCE/domain-model.md#entité-game)) : liste, plateforme, source, genres, modes de jeu, statut, état de sortie, Metascore, trois durées HowLongToBeat, note personnelle (0 à 10), temps passé, notes, jaquette, bannière, date de sortie, identifiants RAWG et IGDB. Seul un jeu possédé a une source. | ✅ |
| JEU-04 | Seul le titre est obligatoire : un jeu s'ajoute vite et se détaille plus tard. Une plateforme manquante, ou la source manquante d'un jeu possédé, est signalée dans la fiche. | ✅ |
| JEU-05 | La fiche montre la bannière en haut, la jaquette posée dessus. | ✅ |
| JEU-06 | La note, le temps passé et les notes forment le verdict, qui ferme la fiche ; pour un jeu terminé ou abandonné, il remonte juste sous la bannière et le titre. Les notes y sont depuis l'[issue #17](https://github.com/SamGVanN/NextGame/issues/17). | ✅ |
| JEU-07 | Les durées se saisissent à la main, en heures ; la fiche ouvre dans le navigateur la recherche du titre sur HowLongToBeat, qui n'a pas d'API utilisable. | ✅ |
| JEU-08 | Un jeu se supprime depuis sa fiche, après une confirmation qui dit que c'est définitif. | ✅ |
| JEU-09 | Une plateforme, une source ou un genre qui manque peut être créé depuis la fiche du jeu, au moment de le choisir. Origine : [LOG de la phase 09](./PLANS/09-recette/LOG.md#suites), retenu pour après la V1. | ⏳ |
| JEU-10 | Le cadrage de la bannière se règle dans la fiche : l'utilisateur choisit la partie de l'image affichée en hauteur, à la souris ou au clavier, et peut la recentrer. Le réglage est gardé avec le jeu (sauvegardes et export compris) et revient au centre quand la bannière change. Origine : [issue #15](https://github.com/SamGVanN/NextGame/issues/15). Conception : [plan 14](./PLANS/14-banner-framing/PLAN.md). | ⏳ |
| JEU-11 | Le Metascore est mis en avant à côté du titre : il se lit et se saisit dans une grande case colorée comme sur Metacritic (vert à partir de 75, jaune à partir de 50, rouge en dessous). Un lien en dessous ouvre dans le navigateur la recherche du titre sur Metacritic, qui montre les critiques. Identifiants et URLs des images sont regroupés dans « External data ». Origine : [issue #17](https://github.com/SamGVanN/NextGame/issues/17). | ✅ |

## CLS — Le classement

| ID | Exigence | Statut |
|---|---|---|
| CLS-01 | Un classement unique réunit les deux listes : un jeu de la liste de souhaits compte double, à rang égal un jeu possédé passe devant. Règle exacte dans [ranking-rules.md](./REFERENCE/ranking-rules.md). | ✅ |
| CLS-02 | Les jeux terminés ou abandonnés n'entrent pas dans le classement. Sur demande, ils s'affichent dans une section à part, sans position. | ✅ |
| CLS-03 | Les trois premiers jeux sont mis en avant sur un podium. Il suit les filtres (et dit alors qu'il ne porte que sur les jeux filtrés, avec la place de chacun dans le classement entier), mais pas le tri du tableau. Une place sans jeu reste visible, vide. | ✅ |
| CLS-04 | Le tableau du classement donne pour chaque jeu : sa place dans la vue, sa position dans le classement entier, son titre, s'il est possédé, son Metascore et ses durées « Main » et « Main + Extra ». Le nombre de jeux affichés sur le total est indiqué. | ✅ |
| CLS-05 | Le tableau se trie par colonne (titre, possession, Metascore, durées) sans changer le classement ni le podium. Tant qu'il est trié, un bandeau le dit, compte les jeux sans valeur (toujours en dernier) et ramène à l'ordre du classement. Le tri dure le temps de la session. Détail dans [ranking-rules.md](./REFERENCE/ranking-rules.md#tri-daffichage). | ✅ |
| CLS-06 | Un clic sur un jeu ouvre sa fiche. | ✅ |

## FLT — Les filtres du classement

| ID | Exigence | Statut |
|---|---|---|
| FLT-01 | Le classement se filtre par plateforme (« sans plateforme » compris), source (« sans source » compris), statut, état de sortie, mode de jeu, genre, Metascore minimum et maximum et partie du titre. Plusieurs valeurs d'un critère s'additionnent ; les critères se combinent. Parmi les listes de choix, la plateforme vient en premier, avant la source. | ✅ |
| FLT-02 | Un jeu sans Metascore est écarté dès qu'une borne de Metascore est fixée. | ✅ |
| FLT-03 | Filtrer ne change ni le classement ni les positions : seule la place dans la vue suit le filtre. | ✅ |
| FLT-04 | Une valeur archivée reste proposée dans les filtres tant qu'un jeu l'utilise. | ✅ |
| FLT-05 | Les filtres restent en place quand on change de page, et s'effacent d'un clic. Ils ne survivent pas à un redémarrage. | ✅ |
| FLT-06 | Une case « Show owned only » ne garde que les jeux possédés et écarte la liste de souhaits. Elle se combine avec les autres filtres et s'efface avec eux. | ✅ |

## VAL — Plateformes, sources et genres

| ID | Exigence | Statut |
|---|---|---|
| VAL-01 | Les plateformes, sources et genres sont trois listes de valeurs gérées par l'utilisateur, livrées avec les valeurs du classeur Excel ([domain-model.md](./REFERENCE/domain-model.md#valeurs-initiales)). | ✅ |
| VAL-02 | Une valeur s'ajoute, se renomme (le nouveau nom vaut pour tous les jeux qui l'utilisent) et change de place par glisser-déposer. | ✅ |
| VAL-03 | Une valeur **ne se supprime jamais** : elle s'archive. Archivée, elle n'est plus proposée pour un nouveau choix mais reste sur les jeux qui l'utilisent ; elle peut être désarchivée. | ✅ |
| VAL-04 | Deux valeurs d'une même liste, archivées comprises, ne peuvent pas avoir le même nom (majuscules ignorées) ; un nom refusé est expliqué. | ✅ |

## MET — Métadonnées

| ID | Exigence | Statut |
|---|---|---|
| MET-01 | Les métadonnées d'un jeu viennent de RAWG (Metascore, bannière, date et état de sortie, identifiant) et, en complément à la demande, d'IGDB (jaquette, bannière, date, identifiant). RAWG propose l'état de sortie TBA pour un jeu annoncé ou dont la date de sortie est à venir, et Released une fois la date passée ([issue #17](https://github.com/SamGVanN/NextGame/issues/17)). Les durées HowLongToBeat ne viennent d'aucune API (JEU-07). | ✅ |
| MET-02 | Aucun résultat n'est pris au hasard : l'application ne choisit seule que si un seul résultat porte exactement le titre du jeu ; sinon l'utilisateur choisit dans la liste des résultats. | ✅ |
| MET-03 | Avant d'appliquer un résultat, l'utilisateur voit chaque champ, sa valeur actuelle et la valeur proposée. Les champs vides sont remplis ; une valeur existante n'est remplacée que si l'utilisateur le demande, champ par champ. | ✅ |
| MET-04 | Une API ne vide jamais un champ, ne modifie jamais le titre et ne remplit jamais plateforme, source ni genres, qui suivent le classement de l'utilisateur. Règles dans [domain-model.md](./REFERENCE/domain-model.md#règles-denrichissement-des-métadonnées). | ✅ |
| MET-05 | Les champs vides de **toute la bibliothèque** se complètent d'un coup depuis RAWG ou depuis IGDB, sans jamais rien remplacer, après une sauvegarde automatique. Le traitement montre sa progression et peut être arrêté. | ✅ |
| MET-06 | Pendant ce remplissage, les jeux pour lesquels l'application ne peut pas choisir seule sont présentés un par un : l'utilisateur choisit le bon résultat, ou passe, au clavier comme à la souris. Un résultat qui est déjà un autre jeu de la bibliothèque ne peut pas être choisi. | ✅ |
| MET-07 | À la fin, un bilan dit combien de jeux ont été complétés, lesquels restent à compléter à la main et pourquoi, et ouvre leur fiche. | ✅ |
| MET-08 | Les clés d'accès aux API se saisissent dans Settings, avec un lien pour les obtenir et un bouton qui les teste. L'utilisateur est prévenu qu'elles sont stockées en clair, et qu'elles ne sont jamais dans une sauvegarde. | ✅ |
| MET-09 | Une API absente, mal configurée ou injoignable n'empêche jamais d'utiliser l'application : le message dit quoi faire, et les valeurs restent saisissables à la main. | ✅ |
| MET-10 | La provenance RAWG est créditée dans les pages qui montrent ses données. | ✅ |
| MET-11 | Configurer IGDB est plus simple qu'aujourd'hui (un compte et une application Twitch). Origine : [issue #4](https://github.com/SamGVanN/NextGame/issues/4) ; solution à étudier. | ⏳ |

## DON — Données et sauvegardes

| ID | Exigence | Statut |
|---|---|---|
| DON-01 | Toute la bibliothèque est sur l'ordinateur de l'utilisateur ; l'application marche sans Internet, hormis les métadonnées. | ✅ |
| DON-02 | La bibliothèque entière (jeux et listes de valeurs, archivées comprises) s'exporte dans un fichier choisi par l'utilisateur. | ✅ |
| DON-03 | Un fichier exporté s'importe : il remplace toute la bibliothèque, après un avertissement et une sauvegarde automatique. Un fichier invalide est refusé en entier, sans rien changer, avec la raison. | ✅ |
| DON-04 | Une sauvegarde automatique précède chaque import, restauration et remplissage en masse des métadonnées. Les 30 plus récentes sont gardées et listées (date, nombre de jeux, taille) ; chacune se restaure après confirmation. | ✅ |
| DON-05 | La base est copiée avant toute mise à jour de sa structure par une nouvelle version ; si la copie échoue, l'application s'arrête sans toucher la base. | ✅ |
| DON-06 | Un export d'une version plus ancienne de NextGame reste importable ; un export d'une version plus récente est refusé avec un message. Format dans [data-safety.md](./DEVELOPMENT/data-safety.md). | ✅ |
| DON-07 | Aucune opération ne laisse la bibliothèque à moitié modifiée. | ✅ |

## SYN — Synchronisation entre deux ordinateurs

Plan : [12 — Synchronisation](./PLANS/12-sync/PLAN.md).

| ID | Exigence | Statut |
|---|---|---|
| SYN-01 | La même bibliothèque s'utilise sur deux ordinateurs, en alternance, à travers un dossier synchronisé par un outil de l'utilisateur (Nextcloud, OneDrive, Syncthing, clé USB…). NextGame n'appelle aucun service de synchronisation. | ⏳ |
| SYN-02 | La synchronisation est facultative et désactivée par défaut ; désactivée, l'application se comporte exactement comme sans elle. La désactiver garde la bibliothèque locale et les fichiers du dossier. | ⏳ |
| SYN-03 | **Aucune donnée n'est perdue**, y compris quand un ordinateur est resté hors ligne et revient avec des changements que l'autre n'a pas. | ⏳ |
| SYN-04 | Les changements faits d'un seul côté passent sans question ; seuls les vrais conflits sont posés à l'utilisateur (même champ changé différemment des deux côtés, jeu supprimé d'un côté et modifié de l'autre, même jeu ajouté des deux côtés, liste réordonnée des deux côtés). Il peut les trancher un par un ou d'un coup, et réunir deux jeux en double. | ⏳ |
| SYN-05 | À la première activation, quand les deux ordinateurs ont déjà des jeux, l'utilisateur choisit de remplacer sa bibliothèque par celle de l'autre, ou de fusionner les deux. | ⏳ |
| SYN-06 | La synchronisation est automatique ; un problème ou un conflit est signalé sans bloquer l'application, avec ce qu'il faut faire. | ⏳ |
| SYN-07 | Les clés d'API et les réglages ne quittent jamais l'ordinateur. | ⏳ |
| SYN-08 | Deux versions différentes de NextGame ne se font pas perdre de données : la plus ancienne demande sa mise à jour. | ⏳ |
| SYN-09 | La synchronisation lie deux ordinateurs au plus ; un troisième est signalé. | ⏳ |

## APP — L'application

| ID | Exigence | Statut |
|---|---|---|
| APP-01 | NextGame est une application de bureau. Chaque version publiée a ses installeurs Windows, Linux et macOS ; Windows est la plateforme utilisée et vérifiée, et Linux avec l'AppImage (vérifié par le propriétaire sous Fedora 45 avec Wayland, le 2026-12-23, avec la 0.2.1 qui a le code de la 0.3.0). | ✅ |
| APP-02 | Trois pages principales : Lists (à l'ouverture), Ranking, Settings. | ✅ |
| APP-03 | Le résultat d'une action (ajout, enregistrement, suppression, import, restauration…) est confirmé par un message ; un message d'erreur dit toujours quoi faire. | ✅ |
| APP-04 | Si la bibliothèque ne peut pas s'ouvrir au démarrage, l'application le dit, donne la cause et rappelle où sont les sauvegardes. | ✅ |
| APP-05 | Settings donne la version de l'application. | ✅ |
| APP-06 | L'interface est en anglais. | ✅ |
| APP-07 | L'interface existe aussi en français. Prévu après la V1 ([domain-model.md](./REFERENCE/domain-model.md#énumérations-fixes)). | ⏳ |
| APP-08 | Settings cherche, sur demande, une version plus récente parmi les releases GitHub publiées du projet, sans passer par un autre site. Le résultat dit que l'application est à jour, ou donne la version disponible avec un lien vers ses nouveautés ; un échec dit pourquoi et comment mettre à jour à la main. Plan : [13 — Mises à jour](./PLANS/13-updates/PLAN.md). | ✅ |
| APP-09 | Une option de Settings, **désactivée par défaut**, fait cette recherche à chaque démarrage, sans le retarder. Une version disponible, comme un échec, est signalée sans bloquer l'application. | ✅ |
| APP-10 | Une version disponible s'installe depuis l'application, après confirmation et une sauvegarde automatique de la bibliothèque, puis l'application redémarre. Seul un installateur signé pour NextGame est accepté. | ✅ |
| APP-11 | Une liste à choix multiples (genres et modes de jeu de la fiche, filtres du classement) montre, fermée, les libellés choisis dans l'ordre de la liste, en entier au survol. Ouverte, elle passe par-dessus la page comme une liste déroulante classique, sans décaler les autres champs. Elle se ferme d'un clic en dehors, avec Échap (sans fermer la fenêtre autour), quand la page défile ou que la fenêtre change de taille. Un champ de recherche ne garde que les choix qui contiennent le texte tapé, sans tenir compte des majuscules ni des accents ; les valeurs déjà choisies le restent. Origine : [issue #14](https://github.com/SamGVanN/NextGame/issues/14). | ✅ |

---

## Hors périmètre

Décisions du propriétaire ; les rouvrir demande une nouvelle décision.

- Comptes, service ou serveur en ligne, télémétrie.
- Application mobile.
- Import automatique depuis Steam ou d'autres boutiques.
- Import du classeur Excel.
- Import « en complément » d'un fichier dans la bibliothèque actuelle : écarté de la V1
  ([LOG de la phase 04](./PLANS/04-backup/LOG.md#suites)).
- Glisser un jeu d'une liste à l'autre : on passe par l'achat (LST-04) ou par la fiche
  ([LOG de la phase 09](./PLANS/09-recette/LOG.md#suites)).
- Synchronisation de plus de deux ordinateurs, des clés d'API ou des préférences d'affichage
  ([plan 12](./PLANS/12-sync/PLAN.md#hors-périmètre)).

## Idées à trier

Repérées pendant le développement, pas encore retenues par le propriétaire. Une idée retenue
devient une exigence ⏳ ; une idée écartée passe dans « Hors périmètre ».

| Idée | Origine |
|---|---|
| Garder un journal de l'application dans un fichier, consultable après la fermeture | [LOG 05](./PLANS/05-api-providers/LOG.md#suites), [LOG 06](./PLANS/06-ui-foundation/LOG.md#suites) |
| Garder les filtres du classement après un redémarrage | [LOG 07](./PLANS/07-ui-main-views/LOG.md#suites) |
| Garder les images en cache pour les voir hors ligne | [LOG 07](./PLANS/07-ui-main-views/LOG.md#suites) |
| Masquer les clés d'API à l'écran, avec un bouton pour les afficher | [LOG 08](./PLANS/08-ui-settings/LOG.md#suites) |
| Montrer, et faire le ménage dans, les copies de la base faites avant une mise à jour | [LOG 04](./PLANS/04-backup/LOG.md#suites), [LOG 08](./PLANS/08-ui-settings/LOG.md#suites) |
| Proposer un export hors du dossier de l'application avant une désinstallation ou une mise à jour | [LOG 10](./PLANS/10-banner-and-fields/LOG.md#suites) |
| Ne plus rechercher à chaque remplissage les jeux déjà cherchés sans résultat utile | [LOG 11](./PLANS/11-fill-missing-metadata/LOG.md#suites) |
| Utiliser vraiment la version macOS (l'identifiant de l'application est à revoir avant) | [LOG 09](./PLANS/09-recette/LOG.md#suites) |
