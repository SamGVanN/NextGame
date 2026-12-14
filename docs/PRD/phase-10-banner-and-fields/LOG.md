# Phase 10 — Journal

## Résumé

En cours depuis le 2026-12-14. PRD écrit et plan validé par le propriétaire.

## Décisions du plan (validées par le propriétaire, 2026-12-14)

- **D1 Périmètre** : bannière et jaquette, « Got it » qui demande la source, plateforme
  facultative, signalement des champs manquants. L'ajout d'une valeur depuis la fiche reste dans
  les Suites du LOG 09.
- **D2 Images existantes** : rangées selon l'hôte de l'URL. `media.rawg.io` va dans la bannière,
  le reste reste dans la jaquette. Même règle pour la migration et pour la conversion des
  exports de version 1.
- **D3 Images des API** : RAWG donne la bannière (`background_image`). IGDB donne la jaquette
  (`cover`) et la bannière (premier `artworks`, à défaut première `screenshots`).
- **D4 Podium** : la jaquette, à défaut la bannière ; le cadre passe en portrait.
- **D5 Migrations** : développement avec une migration 3. Une fois la phase validée et les tests
  verts, elle est fusionnée dans la migration 1 pour livrer un historique propre (voir le PRD,
  « Migrations : développement puis livraison »). Vérifié dans les sources avant de le décider :
  - sqlx 0.9.1 active les clés étrangères par défaut (`sqlx-sqlite`, `options/mod.rs`) et
    applique chaque migration dans une transaction ; `PRAGMA foreign_keys=OFF` y est sans effet ;
  - tauri-plugin-sql 2.7.0 crée un `Migrator` sans option : une migration déjà appliquée dont
    la somme de contrôle a changé est refusée (`VersionMismatch`, `sqlx-core`,
    `migrate/migrator.rs`).
  Conséquence : la base actuelle du propriétaire passera par un export et un import.
- **D6 Plan d'implémentation** : documentation ; domaine ; infrastructure (migration 3, format
  d'export version 2, API) ; application (`setOwned` avec source, plateforme facultative,
  filtre) ; interface ; fusion des migrations ; recette sur l'application installée ; clôture.

## Critères d'acceptation

Aucun vérifié pour l'instant.

## Écarts avec le PRD

Aucun pour l'instant.

## Vérifications

### Démarrage, 2026-12-14 (commit 112ce9d, avant tout changement)

- `npm run check` (PowerShell) : typecheck sans erreur ni avertissement (1503 fichiers) ;
  74 fichiers de test, 949 tests passés.

## Suites

- Lancé depuis Git Bash (`cd /d/...`), vitest échoue au chargement de 43 fichiers de test
  (« Cannot read properties of undefined (reading 'config') ») ; depuis PowerShell, tout passe.
  Probablement la lettre du lecteur vue en `D:` et `d:`, qui fait charger deux fois le moteur de
  vitest. À noter dans `development.md` si cela se confirme.
