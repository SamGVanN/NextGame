# Phase 04 — Journal

En cours depuis le 2026-12-12.

## Résumé

Phase démarrée : branche `phase/04-backup`, décisions de conception validées par le
propriétaire et inscrites dans « Changements de périmètre » du PRD.

## Critères d'acceptation

- [ ] Export puis import redonne les mêmes données — non vérifié : pas encore codé.
- [ ] Fichier invalide refusé sans rien modifier — non vérifié : pas encore codé.
- [ ] Sauvegarde automatique avant import, import arrêté si elle échoue — non vérifié : pas
  encore codé.
- [ ] Rotation à 30 sauvegardes automatiques — non vérifié : pas encore codé.
- [ ] Copie de la base avant migration — non vérifié : pas encore codé.
- [ ] `npm run check` passe — non vérifié.

## Écarts avec le PRD

Aucun pour l'instant.

## Vérifications

Aucune pour l'instant.

## Suites

- Import en mode « compléter » (ajouter les jeux d'un fichier à la bibliothèque actuelle) :
  écarté de la V1 par le propriétaire. Il demanderait des règles de rapprochement (jeux par
  identifiant, listes par libellé, jeux importés en fin de liste). À rapprocher d'un futur
  import du classeur Excel, qui pose le même problème.
