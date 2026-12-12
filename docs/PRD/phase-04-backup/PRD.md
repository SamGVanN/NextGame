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

- [ ] Un export suivi d'un import redonne exactement les mêmes données (test aller-retour,
  listes paramétrables et éléments archivés compris).
- [ ] Un fichier invalide (JSON cassé, champ manquant, référence vers un genre absent, version
  inconnue) est refusé **sans rien modifier**, avec un message qui nomme le problème.
- [ ] Un import crée une sauvegarde automatique avant de remplacer les données ; si elle
  échoue, l'import s'arrête.
- [ ] La rotation garde les 30 sauvegardes automatiques les plus récentes et ne touche pas aux
  exports manuels.
- [ ] Une migration de schéma est précédée d'une copie de la base (vérifié dans
  `npm run tauri dev` avec une migration de test).
- [ ] `npm run check` passe.

## Changements de périmètre

Aucun.
