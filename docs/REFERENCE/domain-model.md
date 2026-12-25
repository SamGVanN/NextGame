# Modèle de domaine — NextGame

> **Ce fichier est la seule description du modèle de données.** PRD, guides et instructions
> d'agents y renvoient au lieu de le recopier. Toute évolution du modèle commence ici.
>
> Origine : le classeur Excel « Gaming list.xlsm » que NextGame remplace. Les listes de valeurs
> initiales ci-dessous reprennent celles de ce classeur.

Le domaine est indépendant de toute technologie : pas de SQLite, de Tauri, de Svelte, de fetch,
ni de bibliothèque externe (Zod compris). Voir [architecture.md](./architecture.md).

---

## Entité `Game`

| Champ | Type | Obligatoire | Règles |
|---|---|---|---|
| `id` | `string` | oui | UUID v4 (format vérifié) |
| `title` | `string` | oui | Espaces de début et de fin retirés, non vide, **unique dans la bibliothèque** (voir [Unicité d'un jeu](#unicité-dun-jeu)) |
| `owned` | `boolean` | oui | `true` = possédé, `false` = liste de souhaits |
| `manualRank` | `ManualRank \| null` | oui | Entier ≥ 1. **`null` si et seulement si le jeu n'est pas classable** (voir [Statut et classement](#statut-et-classement)) |
| `platformId` | `string \| null` | non | UUID v4 d'une entrée de la liste **Plateformes**. `null` : plateforme pas encore choisie (facultative depuis la phase 10) |
| `sourceId` | `string \| null` | non | UUID v4 d'une entrée de la liste **Sources**. Doit être `null` si `owned = false` |
| `genreIds` | `string[]` | oui | UUID v4 d'entrées de la liste **Genres**. Un doublon est refusé. Peut être vide |
| `gameModes` | `GameMode[]` | oui | Un doublon est refusé. Peut être vide |
| `status` | `PlayStatus` | oui | Progression du joueur |
| `releaseState` | `ReleaseState` | oui | Disponibilité du jeu |
| `metascore` | `Metascore \| null` | non | Entier 0–100 |
| `hltbMain` | `Minutes \| null` | non | Durée « Main Story » |
| `hltbMainExtra` | `Minutes \| null` | non | Durée « Main + Extra » |
| `hltbCompletionist` | `Minutes \| null` | non | Durée « Completionist » |
| `rating` | `PersonalRating \| null` | non | Note personnelle 0–10, par pas de 0,5 |
| `timePlayed` | `Minutes \| null` | non | Temps réellement passé sur le jeu |
| `notes` | `string` | oui | Texte libre, `''` par défaut |
| `coverUrl` | `string \| null` | non | URL de la **jaquette**, image en portrait (IGDB). Format non vérifié |
| `bannerUrl` | `string \| null` | non | URL de la **bannière**, image en paysage (RAWG ou IGDB). Format non vérifié (ajouté en phase 10) |
| `releaseDate` | `string \| null` | non | Date ISO `YYYY-MM-DD` qui existe au calendrier (`2025-02-30` refusé) |
| `rawgId` | `number \| null` | non | Identifiant RAWG, pour réinterroger l'API. Entier ≥ 1, **unique dans la bibliothèque** |
| `igdbId` | `number \| null` | non | Identifiant IGDB. Entier ≥ 1, **unique dans la bibliothèque** |
| `createdAt` | `Date` | oui | |
| `updatedAt` | `Date` | oui | |

Les deux images ont chacune leur rôle (phase 10) : la fiche montre la bannière en haut et la
jaquette posée dessus ; les cartes et le podium montrent la jaquette, ou la bannière à défaut.
Avant la phase 10, un seul champ `coverUrl` recevait l'une ou l'autre : la conversion des
exports de version 1 range une URL de `https://media.rawg.io/` dans `bannerUrl` et laisse les
autres dans `coverUrl`. La base n'a pas de migration pour cela : sa migration 1 a déjà les deux
colonnes (fusion avant la première livraison, PRD de la phase 10).

Un champ à compléter est signalé dans la fiche et sur les cartes : la plateforme quand elle est
`null`, la source quand le jeu est possédé et que `sourceId` est `null`.

Un doublon dans `genreIds` ou `gameModes` est une erreur : `createGame()` le refuse au lieu de
le retirer sans rien dire. L'existence des entrées référencées n'est pas vérifiée par le
domaine : ce sont les clés étrangères de la base qui la garantissent (phase 02).

Les durées et le temps de jeu sont stockés **en minutes entières**. Les trois durées reprennent
les catégories de HowLongToBeat, mais se saisissent à la main : le site n'a pas d'API
utilisable (décision du 2026-12-12, phase 05). La fiche du jeu offre un lien vers la recherche
du site sur son titre ([api-providers.md](../DEVELOPMENT/api-providers.md#howlongtobeat)). Une
durée inconnue est `null`.

### Unicité d'un jeu

Un jeu n'est suivi qu'une fois dans la bibliothèque (issue #6), quelle que soit sa liste. Deux
jeux sont le même quand ils ont :

- le même titre, sans tenir compte des majuscules, des accents et de la ponctuation
  (`comparableTitle`, la comparaison de `findExactMatch`) : « Okami » et « Ōkami » sont le
  même jeu ; « Hades » et « Hades II » sont deux jeux ;
- ou le même `rawgId` ;
- ou le même `igdbId`.

Un identifiant `null` n'est pas un identifiant : deux jeux sans `rawgId` ne sont pas le même jeu.

- `addGame` refuse un jeu déjà présent ; `updateGame` refuse un titre ou un identifiant pris
  par un autre jeu ; `applyMetadata` refuse un résultat dont l'identifiant est celui d'un autre
  jeu. L'erreur est une `DuplicateGameError` (une `ValidationError`), qui nomme le jeu déjà là
  et le champ commun (`src/domain/services/duplicateGame.service.ts`, `assertNotInLibrary`).
  L'interface le signale dès la saisie, et le message d'erreur dit quoi faire.
- Un jeu peut garder son propre titre, écrit autrement (« GAME 1 » pour « Game 1 »), et ses
  propres identifiants.
- Tout traitement qui écrit un titre ou un identifiant passe par `assertNotInLibrary`.
- La règle ne répare rien : deux jeux enregistrés comme un seul avant elle restent
  modifiables tant que leur titre et leurs identifiants ne changent pas, et l'import d'une sauvegarde ne la vérifie
  pas (une sauvegarde ancienne doit toujours pouvoir être restaurée). Le doublon se retire à
  la main, en supprimant l'un des deux jeux.

---

## Value objects

Types « brandés » (`number & { readonly __brand: '...' }`) créés uniquement par une fonction
`createXxx()` qui valide l'invariant et lève une `ValidationError` sinon. `NaN`, `Infinity` et
les décimales non prévues sont toujours refusés.

| Value object | Invariant |
|---|---|
| `ManualRank` | Entier ≥ 1 |
| `Metascore` | Entier entre 0 et 100 |
| `Minutes` | Entier ≥ 0 (remplace `HLTB` et `Duration`) |
| `PersonalRating` | Nombre entre 0 et 10, multiple de 0,5 |

---

## Énumérations fixes

Ces listes sont **fixes** : la logique de l'application dépend de leurs valeurs. Le code stocke
un identifiant technique stable (anglais) ; l'interface affiche un libellé, tiré de son
dictionnaire : en anglais en V1, en français après la V1 (libellés français ci-dessous).

### `PlayStatus` — progression

| Code | Libellé | Classable |
|---|---|---|
| `todo` | À faire | oui |
| `started` | Commencé | oui |
| `playing` | En train de jouer | oui |
| `later` | Peut-être plus tard | oui |
| `finished` | Terminé | **non** |
| `abandoned` | Abandonné (DNF) | **non** |

### `ReleaseState` — disponibilité

| Code | Libellé |
|---|---|
| `released` | Sorti |
| `early_access` | Early Access |
| `demo` | Démo disponible |
| `tba` | Pas encore sorti (TBA) |

### `GameMode`

| Code | Libellé |
|---|---|
| `solo` | Solo |
| `coop` | Coop |
| `pvp` | PvP |
| `pve` | PvE |

Un jeu « PvP/PvE » porte les deux modes `pvp` et `pve`.

---

## Listes paramétrables : Plateformes, Sources, Genres

Ces trois listes sont gérées par l'utilisateur dans l'application.

### Entité `ReferenceItem`

Même forme pour les trois listes, chacune dans sa propre table (pour que les clés étrangères ne
puissent pas mélanger une plateforme et un genre).

| Champ | Type | Règles |
|---|---|---|
| `id` | `string` | UUID v4 (format vérifié) |
| `label` | `string` | Espaces retirés, non vide, **unique dans sa liste** (archivées comprises) sans tenir compte de la casse, mais en tenant compte des accents : « Médiéval » et « Medieval » sont deux valeurs différentes |
| `archived` | `boolean` | `false` à la création |
| `sortOrder` | `number` | Entier ≥ 0, ordre d'affichage |

### Règles

- **Ajouter** une valeur : toujours possible si le libellé est unique dans la liste.
- **Renommer** : autorisé. Le nouveau libellé s'applique à tous les jeux qui l'utilisent.
- **Archiver** : la valeur n'est plus proposée pour un nouveau choix, mais reste affichée et
  valide sur les jeux qui l'utilisent déjà. Une valeur archivée peut être désarchivée.
- **Supprimer : impossible.** Aucune opération de suppression n'existe, ni en domaine, ni en
  base. Cela évite les références cassées et les champs vidés en cascade.

### Valeurs initiales

Insérées à la création de la base (phase 02). Ce sont les listes du classeur Excel.

- **Plateformes** : PC, Switch, PlayStation, Xbox.
- **Sources** : Amazon Games, Battle.net, Copie physique, EA, Epic Games, GOG, Origin, Steam,
  Switch, Uplay.
  « Non possédé » n'est pas une source (c'est `owned = false`), et « Démo disponible » est un
  `ReleaseState`.
- **Genres** : Action, Arcade, Aventure, Casse-tête, City builder, Course et Rally, Cyberpunk,
  Enquête, Exploration, Extraction game, Fantasy, FPS, Gestion, Historique, Isométrique,
  Médiéval, Metroidvania / Sidescroller, Monde ouvert, Plateforme, Plateforme 3D,
  Postapocalyptique, Puzzle, RogueLike, RPG, RPG Japo, RTS, Simulateur, Souls Like, Stratégie,
  Survie, Suspense / Horreur, Tour par tour, TPS, Zombies.

---

## Statut et classement

- Un jeu est **classable** si son `status` est classable (voir `PlayStatus`).
- Seuls les jeux classables ont un `manualRank` ; un jeu terminé ou abandonné a `manualRank = null`.
- Dans chaque liste (possédés, non possédés), les `manualRank` des jeux classables sont
  **contigus** : 1, 2, 3… sans trou ni doublon. Toute opération qui ajoute, retire ou déplace
  un jeu renumérote la liste concernée. La renumérotation est une fonction pure du domaine
  (`src/domain/services/rankOrder.service.ts`, couverte à 100 % comme le classement) ; les use
  cases l'appellent puis enregistrent le résultat. Elle part de l'ordre des rangs existants
  (puis du titre) : des rangs incohérents lus en base reviennent ainsi à 1..N.
- Un nouveau jeu classable (`addGame`, fonction `insertGame`) arrive **en tête** de la liste de
  souhaits (un jeu qu'on vient de repérer est un jeu qu'on veut), ou **à la fin** des possédés.
  « Add a game » propose la liste de souhaits par défaut (décision du propriétaire, 2026-12-22,
  branche `feature/add-game-to-wishlist-top`).
- Passer un jeu à `finished` ou `abandoned` lui retire son rang et renumérote sa liste.
  Le repasser dans un statut classable le place **à la fin** de sa liste.
- Changer `owned` déplace le jeu dans l'autre liste et renumérote les deux : un jeu classable
  qui passe dans les possédés arrive **en tête** (un jeu qu'on vient d'acheter est un jeu à
  jouer bientôt) ; un jeu classable qui passe dans la liste de souhaits arrive **à la fin**. La
  règle est la même depuis la fiche et depuis le bouton « Got it » des cartes de la liste de
  souhaits (révision du 2026-12-13, phase 09). « Got it » donne en même temps la source choisie
  dans son menu, ou aucune (phase 10) ; un jeu qui passe dans la liste de souhaits perd sa
  source.

L'algorithme de classement est décrit dans [ranking-rules.md](./ranking-rules.md).

---

## Ports (interfaces du domaine)

Le domaine définit les contrats ; l'infrastructure les implémente.

| Port | Rôle | Phase d'implémentation |
|---|---|---|
| `GameRepository` | `findAll`, `findById`, `save`, `saveAll` (atomique), `delete` (`replaceAll` retiré en phase 04 au profit de `DataSnapshotRepository`) | 02 |
| `ReferenceListRepository` | Pour une liste donnée : `findAll({ includeArchived })`, `findById`, `save`, `saveAll` (atomique, pour réordonner ; ajouté en phase 03). Pas de `delete` | 02 |
| `GameMetadataProvider` | `search(title)` → candidats, chacun avec toutes ses métadonnées (Metascore, jaquette, date, état de sortie proposé). Implémenté par RAWG et IGDB (`getDetails` retiré en phase 05 : inutile) | 05 |
| `DataSnapshotRepository` | `readAll` : les trois listes (archivées comprises) et tous les jeux, en un `DataSnapshot` ; `replaceAll` : remplace les quatre d'un coup, de façon atomique (import et restauration). Une entrée de liste absente du snapshot disparaît | 04 |
| `BackupStorage` | Sauvegardes automatiques, par nom : écrire, lister, lire et supprimer des `DataSnapshot` (la suppression sert à la rotation) | 04 |

Des ports techniques de la couche application complètent ces ports (`src/application/ports/`) :

- `BackupFile` : lit ou écrit un `DataSnapshot` dans le fichier choisi par l'utilisateur
  (export et import manuels) ;
- `SettingsRepository` : les paramètres, c'est-à-dire l'accès aux API (phase 05) ;
- `Logger` : le journal de l'application, qui ne reçoit jamais une clé (phase 05).

Les règles qui portent sur plusieurs objets d'un snapshot (identifiants et libellés uniques,
références présentes, rangs contigus) sont vérifiées par `assertConsistentSnapshot`
(`src/domain/services/snapshot.service.ts`) avant tout remplacement. Rien n'est réparé.

Les signatures exactes vivent dans `src/domain/ports/` : le code fait foi pour le détail.

---

## Règles d'enrichissement des métadonnées

- Aucun « premier résultat » n'est appliqué automatiquement (le classeur Excel le faisait et
  se trompait de jeu). Le code ne choisit seul que si **un seul** candidat porte exactement le
  titre tapé, sans tenir compte des majuscules, des accents et de la ponctuation
  (`findExactMatch`, `src/domain/services/candidateMatch.service.ts`). Sinon (aucun candidat de
  ce titre, ou plusieurs, comme « DOOM » 1993 et 2016), l'interface montre la liste dans une
  fenêtre et l'utilisateur choisit (décision du 2026-12-12, phase 05).
- L'enrichissement ne remplit automatiquement que les champs **vides**. Une valeur existante
  n'est remplacée que si l'utilisateur le demande explicitement, champ par champ (c'était la
  règle « saisie manuelle prioritaire » du Metascore dans l'Excel).
- Une API ne vide jamais un champ : une valeur qu'elle ne connaît pas laisse le champ tel quel,
  même coché.
- L'état de sortie n'est jamais vide : la valeur proposée ne s'applique que si sa case est
  cochée. RAWG propose `tba` pour un jeu annoncé (`tba`) ou dont la date de sortie est à
  venir, `released` une fois la date passée (issue #17, `proposeReleaseState`,
  `src/domain/services/releaseState.service.ts`). `early_access` et `demo` ne se déduisent
  pas d'une date : ils ne sont jamais proposés. Le titre n'est jamais modifié par une API.
- Plateformes, sources et genres ne sont jamais remplis par une API : ils suivent la
  taxonomie de l'utilisateur.

Le choix des champs est une fonction pure du domaine : `pickEnrichment`
(`src/domain/services/enrichment.service.ts`).

### Remplissage en masse

« Fill missing metadata », dans le menu « Manage » de la page Lists (phase 11, `fillMissingMetadata`), complète
d'un coup tous les jeux depuis **une** API, RAWG ou IGDB :

- Seuls les champs **vides** sont remplis : rien n'est jamais remplacé en masse.
- Seuls les jeux qui ont un champ vide que l'API sait remplir sont recherchés
  (`hasFieldToFill`, `FILLABLE_FIELDS`). RAWG : Metascore, bannière, date de sortie, `rawgId`.
  IGDB : jaquette, bannière, date de sortie, `igdbId`.
- Le résultat est pris sans demander (`findCandidateForGame`,
  `src/domain/services/candidateMatch.service.ts`) :
  1. si le jeu a déjà son identifiant pour cette API, le résultat qui porte cet identifiant, et
     aucun autre ;
  2. sinon, le seul résultat qui porte exactement son titre (`findExactMatch`) ;
  3. sinon, quand plusieurs résultats portent exactement son titre et que le jeu a une date de
     sortie, le seul d'entre eux sorti la même année (assouplissement validé par le propriétaire
     le 2026-12-22 : « DOOM » 2016 n'est plus confondu avec « DOOM » 1993).
- Les autres jeux qui ont des résultats passent ensuite par une file de choix, un par un ;
  l'utilisateur choisit ou passe. Leurs résultats sont gardés en mémoire jusqu'à la fin de la
  file, jamais en base.
- Un résultat dont l'identifiant est déjà celui d'un autre jeu de la bibliothèque n'est jamais
  appliqué (règle d'unicité, `assertNotInLibrary`, `findSameGame`). Choix du propriétaire le
  2026-12-22 :
  - pris sans demander, il laisse le jeu « à compléter à la main », avec le jeu déjà présent
    nommé ; le traitement continue. Ce n'est pas un échec : c'est la règle qui protège ;
  - dans la file de choix, il est grisé, avec le titre du jeu qui a déjà cet identifiant, et ne
    peut pas être choisi (ni bouton ni touche). Les résultats sont marqués à la fin de la
    recherche, puis au fil des choix de la file ;
  - un jeu dont **tous** les résultats sont déjà dans la bibliothèque ne passe pas par la file :
    il est « à compléter à la main », signe probable qu'il est en double.
  Un choix passe par `applyMetadata`, qui vérifie encore la règle au moment d'enregistrer.

Voir [api-providers.md](../DEVELOPMENT/api-providers.md).
