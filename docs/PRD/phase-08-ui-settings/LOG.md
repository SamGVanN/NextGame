# Phase 08 — Journal

Terminée le 2026-12-13 : les 7 critères sont vérifiés. Les essais dans l'application sont
reportés à la recette de la phase 09 (R08-1 à R08-10 du guide, avec R04-2 à R04-5 et R05-1,
R05-2, R05-4).

## Résumé

- **Lists of values** : pour les plateformes, les sources et les genres, on peut ajouter,
  renommer sur place, archiver, désarchiver et réordonner par glisser-déposer. Les valeurs
  archivées sont dans un bloc à part. Il n'y a aucune suppression.
- **Access to the APIs** : clé RAWG, Client ID et Client Secret IGDB, enregistrés ensemble.
  Chaque API a un bouton « Test » qui affiche son résultat. Des liens mènent à la page des clés
  RAWG et à la console Twitch. Une mention donne le vrai dossier où les clés sont stockées en
  clair.
- **Data** :
  - export vers un fichier choisi dans la boîte de dialogue native ;
  - import après un avertissement ;
  - tableau des sauvegardes automatiques (date, nombre de jeux, taille), chacune restaurable
    après confirmation.
  Après un import ou une restauration, toute l'interface relit la bibliothèque.
- **About** : version de l'application, mention et lien RAWG.

## Critères d'acceptation

- [x] Une valeur ajoutée, renommée ou archivée se reflète immédiatement dans les fiches et les
  filtres. `SettingsPage.spec.ts` affiche ensemble les pages Settings, Lists et Ranking :
  - « adds a value… » : « Xbox » est proposée tout de suite dans la fiche d'un jeu, et
    stockée ;
  - « renames a value… » : la carte, la fiche et le filtre Platform affichent « Windows » ;
  - « archives a value… » : Switch n'est plus proposée à un autre jeu. Le jeu qui l'utilise la
    garde, marquée « archived », et le filtre aussi tant qu'un jeu l'utilise ;
  - « unarchives a value… », « reorders a list by drag and drop… » : les fiches suivent ;
  - `referenceLists.spec.ts` (store) : chaque action relit les listes, même après un échec ;
  - contre-épreuve : sans la relecture après une action, 6 tests de la page échouent.
- [x] Aucun chemin de l'interface ne permet de supprimer une valeur de liste :
  - `SettingsPage.spec.ts`, « offers no way to delete a value… » : la section des listes n'a
    aucun bouton « delete » ou « remove ». Ses seuls boutons sont Add, Archive, Rename et
    Unarchive ;
  - `architecture.spec.ts` (nouveau bloc) : aucune méthode de suppression dans le port
    `ReferenceListRepository`, son implémentation SQLite, le store et le composant
    `ReferenceListEditor` (commentaires exclus) ;
  - `createUseCases.spec.ts` (phase 03) : aucun use case ne supprime une valeur ;
  - contre-épreuve : un `delete(id)` ajouté au port fait échouer le test d'architecture.
- [x] Un import ou une restauration demande une confirmation et crée une sauvegarde
  automatique au préalable :
  - « warns before an import, and does nothing when the warning is cancelled » : le texte de
    l'avertissement est vérifié. Après « Cancel », aucune boîte de dialogue n'est ouverte et
    aucune sauvegarde n'est créée ;
  - « imports after the warning… » : la sauvegarde `auto_…` contient les 6 jeux d'avant, et
    le tableau la montre (date, 6 jeux). Les pages Lists et Ranking montrent la nouvelle
    bibliothèque ;
  - « restores an automatic backup after a confirmation… » : le texte de la confirmation et la
    nouvelle sauvegarde sont vérifiés. « does nothing when the restore is cancelled » : rien
    ne change ;
  - contre-épreuve : avec un bouton Import sans avertissement, 3 tests échouent.
- [x] Un import refusé (fichier invalide) affiche la raison et ne modifie rien :
  - « refuses an invalid file with the reason, and changes nothing » : le toast affiche
    « This file cannot be imported. Nothing was changed. », ce qu'il faut faire et la raison.
    Les jeux et la liste des sauvegardes sont inchangés, et le refus est journalisé en `info` ;
  - `backups.spec.ts` (store) : même chose. Une sauvegarde automatique devenue invalide a son
    propre texte ;
  - le refus lui-même (aucune écriture, aucune sauvegarde) est testé depuis la phase 04
    (`backup-round-trip.spec.ts`) ;
  - contre-épreuve : sans le texte de refus, 3 tests échouent.
- [x] Le bouton « Tester » distingue clé valide, clé invalide et absence de réseau :
  - `SettingsPage.spec.ts`, 5 cas (`it.each`) : clé valide, clé invalide, pas de réseau, pas
    de clé, réponse incomprise. Chaque cas vérifie l'état affiché (`data-status`), son texte et
    le message d'origine ; l'autre API n'est pas touchée. IGDB est testé à part ;
  - le classement de l'échec vient de `testProviderConnection` (phase 05), testé sur les vraies
    réponses enregistrées ;
  - contre-épreuve : avec un seul message pour tous les échecs, 3 tests échouent.
- [x] Vérifications à la main :
  - R08-1 à R08-10 ajoutés à la section Phase 08 du
    [guide de recette](../phase-09-recette/GUIDE.md) ;
  - R04-2 à R04-5 réécrits avec les libellés et messages réels de la section Data ;
  - R05-1, R05-2, R05-4 et R07-0 alignés sur les libellés réels.
  Les messages cités par le guide ont été relus dans le code (doublon de libellé, fichier de
  paramètres abîmé, JSON invalide).
- [x] `npm run check` passe (sortie plus bas).

## Écarts avec le PRD

Décisions validées au démarrage : voir « Changements de périmètre » du PRD. En plus :

- **Nom de valeur refusé** (vide ou déjà pris) : même traitement que les fichiers refusés de
  la décision D5. Il a son propre message (« This name cannot be used. », et quoi faire) et il
  est journalisé en `info`, car l'utilisateur le corrige lui-même. Le bouton « Add » est grisé
  tant que le champ est vide.
- **Filtres effacés** après un import ou une restauration : ils pouvaient nommer des valeurs
  que la nouvelle bibliothèque n'a pas.
- **Erreur corrigée dans le guide (R07-4)** : il disait que le filtre Source ne propose pas
  « Origin ». Or « Origin » est active dans `recette-20-jeux.json`, et le filtre propose toutes
  les valeurs actives.
- `describeError` renvoie un niveau de log (`'error' | 'info' | null`) au lieu d'un booléen ;
  `notifications.attempt` accepte un texte de refus. Règle notée dans `coding-standards.md`.
- La composition root donne aussi à l'interface :
  - `files` (port `FileDialog`, sur `tauri-plugin-dialog`) ;
  - `version` (`getVersion()`, lue une seule fois) ;
  - `dataFolder` (`appDataDir()`, permission `core:path:default` déjà incluse dans
    `core:default`).
- Portée de l'opener : trois adresses exactes (`https://rawg.io/`, `https://rawg.io/apidocs`,
  `https://dev.twitch.tv/console`). `tauri-config.spec.ts` vérifie qu'elle est égale à la liste
  `EXTERNAL_LINKS` de `links.ts`. Code du plugin relu (`scope.rs` 2.7.3) : une adresse est
  comparée au motif `glob` de chaque entrée, donc une adresse exacte n'autorise qu'elle-même.
- Le nom proposé pour un export est `nextgame-export-AAAA-MM-JJ.json` (date locale). Les dates
  des sauvegardes s'affichent en `AAAA-MM-JJ HH:mm`.
- Composants que le PRD ne liste pas : `ReferenceListEditor`, `ProviderSettingsForm`,
  `BackupsPanel`, `ExternalLink`.
- Modules `.ts` ajoutés, couverts à 100 % :
  - les stores `providerSettings.svelte.ts` et `backups.svelte.ts` ;
  - `format/backup.ts` ;
  - `infrastructure/tauri/TauriFileDialog.ts`.
  Le store des listes gagne `active`, `archived`, `add`, `rename`, `archive`, `unarchive` et
  `move`.
- Doublures et aides de test : `FakeFileDialog` ; `startedOn()` (dans `startedApp.ts`) ;
  `renderStarted()` (dans `pageTest.ts`), pour remplir le stockage avant d'afficher une page.
- Le toast de succès d'un remplacement s'affiche avant la fin de la relecture : les tests
  attendent l'affichage de la nouvelle bibliothèque, pas le toast.

## Vérifications (2026-12-13)

Lancées depuis `D:\SamPerso\Repos\NextGame` (PowerShell), sur la branche
`phase/08-ui-settings`.

`npm run check` :

```
COMPLETED 1497 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS
 Test Files  72 passed (72)
      Tests  916 passed (916)
```

`npm run test:coverage` (domaine, application, infrastructure et `.ts` de la présentation) :

```
Statements   : 100% ( 1197/1197 )
Branches     : 100% ( 599/599 )
Functions    : 100% ( 468/468 )
Lines        : 100% ( 1023/1023 )
```

`npm run build` : « Wrote site to "build" ✔ done ».

`cargo check` : aucun avertissement. Les capabilities modifiées sont validées à la compilation
par `tauri-build`. `cargo test` : 5 tests passés.

Contre-épreuves (une modification temporaire à la fois, annulée par `git checkout`) :

| Modification | Résultat |
|---|---|
| Pas de relecture des listes après une action | 6 tests de `SettingsPage.spec.ts` échouent |
| Bouton Import sans avertissement | 3 échouent |
| Un seul message pour tous les échecs du test | 3 échouent |
| `delete(id)` ajouté au port des listes | 1 test d'architecture échoue |
| Import sans texte de refus | 3 échouent (page et store) |
| Remplacement sans relire la bibliothèque | 2 échouent |

Aucune dépendance ajoutée ni mise à jour (`package.json` et `Cargo.toml` inchangés) ;
`npm audit --omit=dev` : 0 vulnérabilité. Les commandes de build et de lancement ne changent
pas : `development.md` reste à jour. `npm run tauri dev` : non lancé, essais reportés à la
recette (R08-1 à R08-10).

## Suites

- Les copies `pre-migration_….db` (phase 04) ne sont pas montrées dans la page : elles restent
  dans le dossier `backups`, jamais supprimées.
- Le toast de succès d'un import pourrait attendre la fin de la relecture.
- Un champ de clé masqué (avec un bouton « afficher ») cacherait les clés à l'écran ; elles
  restent en clair dans `settings.json`.
- Comme pour les jeux (R07-2), si la valeur glissée revient un instant à sa place, réordonner
  la liste dans le store avant l'appel au use case.
