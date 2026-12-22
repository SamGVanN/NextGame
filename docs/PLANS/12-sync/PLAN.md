# Plan 12 : Synchronisation entre machines

> Plan validé par le propriétaire le 2026-12-22 (sous le nom « PRD — Phase 12 »). Il livre les
> exigences **SYN-01 à SYN-09** de
> [PRODUCT.md](../../PRODUCT.md#syn--synchronisation-entre-deux-ordinateurs), en ⏳ jusqu'à la
> fin du plan. La synchronisation, hors v1 jusque-là, entre dans le périmètre du projet avec ce
> plan ; `PRODUCT.md` est mis à jour pendant le plan (voir « Critères d'acceptation »).

## Objectif

Utiliser NextGame sur deux machines, en alternance, avec la même bibliothèque, à travers un
dossier synchronisé par un outil externe (Nextcloud, OneDrive, Dropbox, Syncthing, clé USB…),
**sans jamais perdre de donnée**, y compris quand une machine est restée hors ligne et revient
avec des changements que l'autre n'a pas.

NextGame reste local et hors ligne d'abord : il n'appelle aucun service de synchronisation, il
écrit et lit des fichiers dans un dossier choisi par l'utilisateur. Le transport est l'affaire
de l'outil de synchronisation de l'utilisateur.

Origine : discussion du 2026-12-22 avec le propriétaire. Ses choix :

1. usage en alternance, mais une machine peut avoir été hors ligne : fusion « à trois », jamais
   de décision par date ;
2. fusion jeu par jeu et champ par champ, seuls les vrais conflits sont demandés ;
3. classement : un seul côté a réordonné une liste → son ordre ; les deux → l'utilisateur
   choisit ; un ajout sans voisin va en fin de liste ;
4. un fichier par machine, que seule cette machine écrit ;
5. les clés d'API ne voyagent jamais : seule la bibliothèque est synchronisée ;
6. synchronisation automatique, bandeau non bloquant en cas de problème ou de conflit ;
7. première activation sur une machine qui a déjà des jeux : « Remplacer » ou « Fusionner » ;
8. versions différentes : l'ancienne affiche « mets à jour » ; la nouvelle ne compare que les
   champs connus des deux formats ;
9. deux machines au plus ;
10. conflits : « Combine » pour un doublon, « Keep all » pour trancher d'un coup ; écriture
    regroupée sur 5 secondes.

## Dépendances

Phase 11.

## Périmètre

### Modes

- **Local uniquement** : le mode **par défaut**, à l'installation comme après une mise à jour.
  Aucun code de synchronisation ne s'exécute : pas de fichier écrit hors de `<appDataDir>`, pas
  de lecture du dossier, pas de bandeau. Le comportement est exactement celui d'aujourd'hui.
- **Synchronisé** : activé dans Settings, en choisissant un dossier et un nom de machine. Il
  marche aussi avec **une seule machine** : la machine publie son fichier, ne trouve pas d'autre
  fichier, et n'a rien à fusionner. Le dossier sert alors de copie toujours à jour de la
  bibliothèque.
- **Désactivation** : la synchronisation s'arrête, la bibliothèque locale reste telle quelle, les
  fichiers du dossier ne sont **pas** supprimés, la base de fusion locale est effacée. Une
  réactivation repasse par la première activation (voir plus bas).

### Fichiers

| Fichier | Lieu | Contenu |
|---|---|---|
| `nextgame-<nom>.json` | dossier de synchronisation | La bibliothèque de cette machine. Seule cette machine l'écrit. |
| Base de fusion (`sync-base.json`) | `<appDataDir>/sync/` | Le fichier de l'autre machine tel qu'il était à la dernière fusion réussie. |
| Configuration (dossier, nom et UUID de la machine) | `settings.json` | Propre à chaque machine, jamais synchronisée. |

- **Format** : celui des sauvegardes (`nextgame-backup`, même `data`, même gestion des
  versions, voir [data-safety.md](../../DEVELOPMENT/data-safety.md#format-de-sauvegarde-unique)),
  avec en plus l'identité de la machine qui l'a écrit : `machine: { id, name }`. L'UUID est la
  vraie identité ; le nom, saisi à l'activation et pré-rempli avec le nom de l'ordinateur, ne
  sert qu'à l'affichage et au nom du fichier.
- **Écriture sûre** : un fichier temporaire, puis un renommage. L'autre machine ou l'outil de
  synchronisation ne lit jamais un fichier à moitié écrit.
- **Jamais dans la synchronisation** : clés d'API, jeton IGDB, configuration de la
  synchronisation, base de fusion, sauvegardes automatiques.

### Quand

- **Écriture** du fichier de la machine après chaque modification de la bibliothèque, en
  regroupant les modifications faites dans les 5 secondes, et à la fermeture de l'application
  quand elle est possible (une fermeture brutale n'en perd que les 5 dernières secondes, que la
  bibliothèque locale garde). Pas d'écriture tant que des conflits attendent une décision.
- **Lecture et fusion** au démarrage et sur le bouton « Sync now » de Settings.
- L'application reste utilisable pendant et après une synchronisation, réussie ou non.

### Fusion à trois

Trois états : la **base**, l'état **local** et le fichier de l'**autre** machine. La base est
**le fichier de l'autre machine tel qu'il était à la dernière fusion réussie**, et non le
résultat de cette fusion : l'autre machine peut avoir publié de nouveaux changements avant
d'avoir reçu ce résultat, et son fichier ne contient alors pas les changements locaux déjà
fusionnés. Comparé au résultat de la fusion, il les ferait passer pour annulés, et la fusion
les effacerait. Comparé à son propre fichier précédent, il ne montre que ses vrais changements.

- Fichier de l'autre machine identique à la base : rien à fusionner ; la machine publie son
  fichier comme d'habitude.
- Fichier de l'autre machine différent de la base : fusion à trois, avec les règles
  ci-dessous. Quand l'état local n'a rien que l'autre n'ait pas, elle revient à reprendre
  l'état de l'autre.

Règles de fusion, pour les jeux et pour les plateformes, sources et genres :

- **Ajouté d'un seul côté** : gardé.
- **Modifié d'un seul côté** : la version modifiée.
- **Modifié des deux côtés** : fusion champ par champ. Le même champ changé des deux côtés avec
  deux valeurs différentes est un **conflit**. `updatedAt` ne compte pas : il prend la plus
  récente des deux.
- **Supprimé d'un côté, inchangé de l'autre** : supprimé. Une plateforme, une source ou un genre
  n'est jamais supprimé (règle des listes paramétrables) : seul l'archivage se fusionne.
- **Supprimé d'un côté, modifié de l'autre** : **conflit**, « garder » proposé par défaut.
- **Doublon** : deux jeux d'UUID différents que la règle d'unicité tient pour le même jeu
  (`findSameGame` : titre normalisé, `rawgId`, `igdbId`) sont un **conflit** : l'utilisateur
  choisit celui qu'il garde. Pour les listes paramétrables, le même nom normalisé.
- **Ordre des listes** (possédés, liste de souhaits), fusionné comme un ordre et jamais comme
  des nombres ; les rangs sont ensuite renumérotés 1..N par `rankOrder.service.ts` :
  - un seul côté a réordonné la liste : son ordre, et les jeux ajoutés par l'autre côté sont
    insérés après le même voisin qu'ils avaient ;
  - les deux côtés l'ont réordonnée : **conflit**, l'utilisateur choisit l'un des deux ordres,
    puis les ajouts de l'autre côté sont insérés de la même façon ;
  - un jeu ajouté dont le voisin n'existe plus va en fin de liste.
- **Contrôle final** : le résultat passe par `assertConsistentSnapshot` et la règle d'unicité
  avant d'être appliqué, puis remplace la bibliothèque par `replaceLibrary`, qui fait une
  sauvegarde automatique avant. Le fichier de la machine n'est réécrit qu'après ce
  remplacement réussi ; la base devient alors le fichier de l'autre machine qui vient d'être
  fusionné.

### Conflits

- Un bandeau signale « N conflicts to resolve » et ouvre une fenêtre qui les présente un par un :
  les deux versions côte à côte, le nom de chaque machine, et un choix par conflit :

  | Conflit | Choix |
  |---|---|
  | Même champ modifié des deux côtés | Valeur de cette machine / de l'autre, champ par champ, regroupés par jeu |
  | Supprimé d'un côté, modifié de l'autre | « Keep » (par défaut) / « Delete » |
  | Doublon | Garder celui de cette machine / celui de l'autre / « Combine » |
  | Ordre d'une liste réordonnée des deux côtés | Ordre de cette machine / de l'autre |

- **« Combine »**, pour un doublon : l'utilisateur choisit le jeu gardé, dont les champs vides
  sont remplis par ceux de l'autre, sans rien remplacer (comme le remplissage des métadonnées) ;
  les deux jeux n'en font plus qu'un. Sans ce choix, ce qui n'a été saisi que sur le jeu écarté
  ne serait plus que dans la sauvegarde automatique.
- **« Keep all from this computer »** et **« Keep all from [machine] »**, en haut de la fenêtre,
  tranchent d'un coup tous les conflits restants en faveur d'une machine (pour un doublon : le
  jeu de cette machine, combiné). Ils ne touchent pas à ce que la fusion a réglé sans question.
- Tant qu'il reste un conflit, rien n'est appliqué et le fichier de la machine n'est pas publié.
  L'application reste utilisable : la fusion est recalculée depuis la base, l'état local et le
  fichier de l'autre à chaque ouverture de la fenêtre.

### Première activation

Il n'y a pas encore de base.

- Dossier sans fichier d'autre machine : la machine publie son fichier.
- Bibliothèque locale vide : l'état de l'autre machine est repris.
- Les deux ont des données : l'utilisateur choisit
  - **« Replace my library with [machine] »** : la bibliothèque de l'autre machine remplace la
    bibliothèque locale (sauvegarde automatique avant) ;
  - **« Merge »** : fusion à partir d'une base vide, avec appariement automatique de ce qui est
    identique (jeux par la règle d'unicité, listes paramétrables par le nom normalisé) ; seuls
    les vrais écarts deviennent des conflits.

### Versions différentes de NextGame

- **Fichier de l'autre machine dans un format plus récent** : pas de fusion ; un bandeau dit
  « [machine] uses a newer version of NextGame: update this computer to sync ». La machine
  continue de publier son propre fichier.
- **Fichier de l'autre machine dans un format plus ancien** : il est converti comme un import,
  et les champs que son format ne connaît pas sont tenus pour **inchangés** de ce côté. Sans
  cette règle, un champ ajouté par la nouvelle version serait vu comme vidé par l'autre machine
  et effacé.

### Deux machines au plus

La synchronisation lie deux machines au plus : l'absence de perte n'est démontrée que pour deux
(au-delà, une machine peut relayer une version ancienne des changements d'une autre, et il
faudrait savoir champ par champ qui a vu quelle version).

- Un fichier qui porte l'UUID de cette machine (ancien nom de la machine) est ignoré.
- Fichiers de plus d'une autre machine dans le dossier : pas de fusion, un bandeau dit « More
  than two computers use this sync folder: keep only two, or choose another folder ». La machine
  continue de publier son propre fichier.

### Erreurs

- **Dossier introuvable ou inaccessible** : la synchronisation est passée, l'application
  fonctionne sur les données locales, un bandeau dit quoi faire (« Sync folder X not found: check
  that it is reachable, then Sync now »). Erreur attendue et affichée : journalisée au niveau
  Information.
- **Fichier de l'autre machine absent** (pas encore téléchargé par l'outil de synchronisation) :
  rien n'arrive de ce côté. Un fichier absent n'est **jamais** lu comme une bibliothèque vide.
- **Fichier de l'autre machine illisible ou invalide** : pas de fusion, bandeau avec le nom du
  fichier, erreur journalisée en erreur. Jamais lu comme une bibliothèque vide.
- **Échec d'écriture** du fichier de la machine : bandeau, erreur journalisée ; la
  bibliothèque locale n'est pas touchée et une nouvelle écriture est tentée à la modification
  suivante ou au « Sync now ».

### Code

- **Domaine** : la fusion à trois de deux `DataSnapshot` avec leur base, fonction pure qui rend
  soit le résultat, soit la liste des conflits ; l'application des choix de l'utilisateur ; la
  fusion des ordres de liste. Couverture à 100 %, comme le classement.
- **Application** : use cases d'activation, de désactivation, de synchronisation (lecture,
  fusion, application, publication), de résolution des conflits ; un port pour le dossier de
  synchronisation, un pour la base de fusion.
- **Infrastructure** : le dossier de synchronisation et la base de fusion par `tauri-plugin-fs`
  (écriture temporaire puis renommage). Le dossier choisi doit rester accessible d'un lancement
  à l'autre : voir « Risques ».
- **Interface** : section « Sync » de Settings (activer, dossier, nom de la machine, état de la
  dernière synchronisation, « Sync now », désactiver), choix de la première activation, bandeau,
  fenêtre des conflits.
- **Documentation** : `PRODUCT.md` (exigences SYN passées à ✅), `data-safety.md`
  (fichiers, emplacements, ce qui ne voyage pas), `architecture.md` (nouveaux ports).

## Hors périmètre

- Plus de deux machines (voir « Deux machines au plus »).
- Un service ou un serveur de synchronisation, un compte, un appel réseau de NextGame pour
  synchroniser.
- La synchronisation des clés d'API ou de préférences d'affichage.
- La synchronisation pendant que l'application est ouverte, autrement qu'au démarrage et par
  « Sync now » (pas de surveillance du dossier).
- Le chiffrement des fichiers de synchronisation.
- La recherche et la reprise des copies en conflit créées par les outils de synchronisation :
  le fichier par machine les rend impossibles.

## Critères d'acceptation

- [ ] `PRODUCT.md` (SYN à ✅), `data-safety.md` et `architecture.md` décrivent la synchronisation : modes,
  fichiers et emplacements, ce qui ne voyage jamais, règles de fusion.
- [ ] En mode local uniquement (par défaut), aucun fichier n'est écrit hors de `<appDataDir>`,
  le dossier n'est jamais lu, aucun bandeau ne s'affiche (tests).
- [ ] Avec une seule machine, le fichier est publié après chaque modification et aucune fusion
  n'a lieu (tests).
- [ ] La fusion à trois est couverte à 100 % : chaque ligne du tableau, chaque règle de fusion,
  chaque conflit, les doublons, l'archivage des listes paramétrables, les ordres de liste
  (un côté, deux côtés, voisin disparu) (tests du domaine).
- [ ] Le cas de la machine restée hors ligne ne perd rien : ses ajouts et ceux de l'autre machine
  sont tous dans le résultat (test du use case).
- [ ] Le cas du fichier en retard ne perd rien : la machine A fusionne puis publie, la machine B
  publie de nouveaux changements sans avoir reçu le fichier de A ; à la fusion suivante, A garde
  ses changements et reçoit ceux de B (test du use case).
- [ ] Un fichier absent, illisible ou invalide n'est jamais lu comme une bibliothèque vide ; un
  dossier inaccessible laisse l'application utilisable avec un bandeau qui dit quoi faire
  (tests).
- [ ] Une sauvegarde automatique précède tout remplacement de la bibliothèque par la
  synchronisation ; le fichier de la machine n'est publié qu'après un remplacement réussi
  (tests).
- [ ] Conflits : rien n'est appliqué ni publié tant qu'il en reste ; chaque choix est respecté,
  « Combine » ne remplit que les champs vides du jeu gardé, « Keep all » ne tranche que les
  conflits (tests du use case et de la fenêtre).
- [ ] Deux machines au plus : un fichier d'une troisième machine bloque la fusion avec le
  bandeau, la machine continue de publier ; un fichier portant l'UUID de cette machine est
  ignoré (tests).
- [ ] Première activation : « Replace » et « Merge » se comportent comme décrit, appariement
  compris ; les cas sans question aussi (tests).
- [ ] Versions : un format plus récent est refusé avec le bandeau ; un format plus ancien ne vide
  aucun champ qu'il ne connaît pas (tests avec un fichier de la version 1).
- [ ] Les clés d'API, le jeton IGDB et la configuration de la synchronisation ne figurent jamais
  dans un fichier de synchronisation (test).
- [ ] Le dossier choisi reste accessible après un redémarrage de l'application (essai dans
  `npm run tauri dev`, noté dans le `LOG.md`).
- [ ] Essai réel sur deux machines à travers un dossier synchronisé, dont le scénario de la
  machine hors ligne, joué par le propriétaire (résultat dans le `LOG.md`).
- [ ] `npm run check` et `npm run test:coverage` (100 % sur le classement et la fusion) passent.

## Risques

- **Accès au dossier d'un lancement à l'autre** : aujourd'hui, les capacités Tauri n'ouvrent que
  `$APPDATA/backups`, et un chemin choisi par la boîte de dialogue n'est ouvert que pour la
  session ([FsBackupFile.ts](../../../src/infrastructure/filesystem/FsBackupFile.ts)). Il faudra
  sans doute `tauri-plugin-persisted-scope` ou une portée élargie : à étudier au plan, avec le
  skill `dependency-compatibility`.
- **Taille de la fusion** : c'est la partie la plus délicate du projet après le classement ; elle
  doit rester dans le domaine, pure et testée de façon exhaustive.
- **Outil de synchronisation lent** : un fichier pas encore téléchargé retarde la fusion à la
  synchronisation suivante. C'est voulu : rien n'est perdu, rien n'est inventé.
- **Horloges des machines** : elles n'interviennent dans aucune décision, seulement dans
  `updatedAt`.
- **Questions en trop** : quand l'autre machine renvoie une valeur qu'elle a reçue de cette
  machine, alors qu'elle a changé ici depuis, la fusion y voit deux changements et pose la
  question. Rien n'est perdu ; c'est le prix d'une base simple, sans historique par champ.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-22 | Documentation seulement : `project.md` est absorbé par [PRODUCT.md](../../PRODUCT.md) ; le critère d'acceptation et la section « Code » nomment `PRODUCT.md`. Le reste du plan ne change pas. | Restructuration de la documentation demandée par le propriétaire (exigences produit à part, phases renommées en plans), branche `docs/product-prd`. |
