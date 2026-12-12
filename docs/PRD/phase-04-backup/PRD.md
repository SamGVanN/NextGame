# PRD — Phase 04 : Sauvegardes

## Objectif

Exporter, importer et restaurer toutes les données sans jamais risquer de les perdre. Les règles
complètes sont dans [data-safety.md](../../DEVELOPMENT/data-safety.md), qui fait foi.

## Dépendances

Phase 03.

## Périmètre

- Plugins `tauri-plugin-fs` (dossier `backups/` des données de l'app uniquement) et
  `tauri-plugin-dialog`, avec permissions minimales.
- `src/infrastructure/backup/backupSchema.ts` : schéma Zod du format `nextgame-backup`
  version 1, et conversion depuis les versions antérieures (aucune pour l'instant).
- `FsBackupStorage` implémente `BackupStorage`.
- Use cases :
  - `exportBackup(destination)` : écrit un fichier au format unique ;
  - `importBackup(source)` : valide tout, sauvegarde automatique, puis `replaceAll` ;
  - `listAutoBackups()` : date, nombre de jeux, taille ;
  - `restoreAutoBackup(nom)` : même déroulement que l'import.
- Rotation : 30 sauvegardes automatiques gardées.
- Rust : copie de `nextgame.db` dans `backups/` avant l'application de migrations en attente.

## Hors périmètre

Interface (phase 08), import du classeur Excel, chiffrement, compression, cloud.

## Critères d'acceptation

- [x] Un export suivi d'un import redonne exactement les mêmes données (test aller-retour,
  listes paramétrables et éléments archivés compris).
- [x] Un fichier invalide (JSON cassé, champ manquant, référence vers un genre absent, version
  inconnue) est refusé **sans rien modifier**, avec un message qui nomme le problème.
- [x] Un import crée une sauvegarde automatique avant de remplacer les données ; si elle
  échoue, l'import s'arrête.
- [x] La rotation garde les 30 sauvegardes automatiques les plus récentes et ne touche pas aux
  exports manuels.
- [x] Une migration de schéma est précédée d'une copie de la base (tests automatiques :
  `cargo test` sur la copie, `tauri-config.spec.ts` sur le câblage ; essai manuel reporté au
  [guide de recette](../phase-09-recette/GUIDE.md), scénarios R04-6 et R04-7).
- [x] `npm run check` passe.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-12 | L'import et la restauration remplacent les jeux **et** les trois listes dans une seule transaction, via un nouveau port `DataSnapshotRepository` (`readAll`, `replaceAll`). Une entrée de liste absente du fichier disparaît. `GameRepository.replaceAll` est retiré | Les jeux référencent les listes par identifiant (clés étrangères) : on ne peut pas remplacer les uns sans les autres. Une restauration remet un état complet ; l'état d'avant reste dans la sauvegarde automatique. Validé par le propriétaire du projet |
| 2026-12-12 | Un seul port applicatif, `BackupFile`, pour le fichier choisi par l'utilisateur : il lit ou écrit le fichier, le convertit en JSON et le valide (Zod en infrastructure). Les use cases ne manipulent que des `DataSnapshot` | L'application n'importe pas `infrastructure/`. Validé par le propriétaire du projet |
| 2026-12-12 | Un fichier est refusé en entier, avec un message qui nomme le problème, s'il contient une référence vers une plateforme, une source ou un genre absent, un identifiant en double, un libellé en double dans une liste ou des rangs non contigus. Aucune renumérotation | « Valider tout, jamais d'import partiel » (data-safety.md). Validé par le propriétaire du projet |
| 2026-12-12 | Si la copie de la base avant migration échoue, une boîte de dialogue native donne le chemin et la cause, puis l'application se ferme sans ouvrir la base | En release il n'y a pas de console : une erreur de démarrage serait invisible. Validé par le propriétaire du projet |
| 2026-12-12 | En développement seulement, les use cases de sauvegarde sont exposés sur `window.__nextgame` | Seul moyen de vérifier les permissions fs et dialog dans `npm run tauri dev` avant la phase 08. Validé par le propriétaire du projet |
| 2026-12-12 | L'import ne fait que **remplacer** la bibliothèque. Un mode « compléter » est écarté de la V1 | Décision du propriétaire du projet ; noté dans les Suites du LOG |
| 2026-12-12 | Aucun essai dans `npm run tauri dev` en phase 04 : le critère de la copie avant migration est vérifié par des tests automatiques (`cargo test`, tests du câblage) ; l'essai manuel (migration de test, échec de la copie) et ceux de l'export et de l'import avec les vrais plugins vont au guide de recette de la phase 09. La décision D5 (exposition dans la console) reste, sans servir dans cette phase | Le propriétaire fait le moins d'essais manuels possible avant la fin de la phase 08. Validé par le propriétaire du projet |
