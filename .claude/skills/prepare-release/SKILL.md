---
name: prepare-release
description: À utiliser quand le propriétaire de NextGame veut publier une nouvelle version (« prépare la v0.4.0 », « on sort une version »). Monte la version dans tous les fichiers qui la portent, transforme la section « Non publié » de CHANGELOG.md en notes de la version, vérifie tout, puis s'arrête avant le tag et la publication, qui reviennent au propriétaire.
---

# Préparer une version

Une version se prépare sur une branche, est fusionnée dans `main` avec l'accord du
propriétaire, puis le tag `v<version>` lance le workflow de release
([development.md](../../../docs/DEVELOPMENT/development.md#publier-une-version)), qui crée une
release **brouillon**. La publication de ce brouillon met la version à disposition de toutes
les copies installées (mises à jour depuis *Settings*) : elle n'est jamais faite par un agent.

## Étapes

1. **Partir de `main` à jour**, sur une branche `chore/release-<version>`.
2. **Choisir la version** avec le propriétaire, en semver : tant que NextGame est en `0.x`,
   une nouveauté monte le second chiffre (`0.3.0` → `0.4.0`), une correction seule le
   troisième (`0.3.0` → `0.3.1`).
3. **Monter la version** partout où elle est écrite, sans rien d'autre :

   | Fichier | Où |
   |---|---|
   | `package.json` | `"version"` |
   | `package-lock.json` | `"version"` en tête, et celle du paquet `""` |
   | `src-tauri/tauri.conf.json` | `"version"` |
   | `src-tauri/Cargo.toml` | `version` de `[package]` |
   | `src-tauri/Cargo.lock` | `version` du paquet `nextgame` (ou `cargo check` dans `src-tauri/`) |

4. **Écrire les notes** dans `CHANGELOG.md` :
   - la section `## Non publié` devient `## v<version>` ;
   - une section `## Non publié` vide est remise au-dessus ;
   - relire les notes comme un utilisateur qui découvre la version : sous-sections claires,
     rien de technique, rien d'annoncé qui ne soit livré (`docs/PRODUCT.md`, exigences ✅) ;
   - comparer avec les commits depuis la dernière version et ajouter ce qui manque (skill
     [update-changelog](../update-changelog/SKILL.md)) :
     ```bash
     git log --no-merges --format='%s' $(git describe --tags --abbrev=0)..HEAD | grep -E '^(feat|fix)'
     ```
5. **Vérifier**, et ne rien commiter si une commande échoue :
   ```bash
   node scripts/check-release-version.mjs v<version>
   node scripts/release-notes.mjs <version>
   npm run check
   npm run test:coverage
   ```
6. **Commiter** : `chore: prepare release <version>` (voir
   [git.md](../../../docs/REFERENCE/git.md)).
7. **S'arrêter là** et le dire au propriétaire, avec les notes. Lui seul :
   - fusionne la branche dans `main` ;
   - pousse le tag `v<version>` sur `main` ;
   - relit puis publie la release brouillon, après avoir vérifié qu'elle contient
     `latest.json` et un `.sig` par installateur.

## Règles

- Ne jamais pousser de tag, lancer le workflow, publier ou supprimer une release sans
  l'accord explicite du propriétaire : une release publiée part chez tous les utilisateurs.
- Une version déjà publiée ne se republie pas : on monte la version.
- Si le workflow s'arrête au job *Vérifier*, son message dit quoi corriger (version, notes,
  secrets de signature) : corriger sur une branche, jamais en modifiant le workflow pour
  contourner la vérification.
