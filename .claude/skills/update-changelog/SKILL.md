---
name: update-changelog
description: À utiliser dès qu'un changement est visible par l'utilisateur de NextGame (fonctionnalité, correction, texte ou comportement de l'interface, installation, mise à jour, format des fichiers qu'il manipule), avant de commiter ou de fusionner la branche. Ajoute ou corrige l'entrée de la section « Non publié » de CHANGELOG.md, dont le workflow tire les notes de la release GitHub.
---

# Tenir CHANGELOG.md à jour

`CHANGELOG.md`, à la racine, dit ce que chaque version change pour ses utilisateurs. Le
workflow de release copie la section `## v<version>` dans la release GitHub et s'arrête si elle
manque (`scripts/release-notes.mjs`). Une entrée oubliée est donc une nouveauté que personne
ne connaîtra.

## Quand

Une entrée **est due** quand la branche change ce que l'utilisateur voit ou peut faire :

- fonctionnalité nouvelle ou modifiée (une exigence de `docs/PRODUCT.md` qui passe à ✅ ou qui
  change) ;
- correction d'un défaut qu'un utilisateur a pu rencontrer ;
- texte, page, menu ou bouton de l'interface renommé, déplacé ou retiré ;
- installation, mise à jour, sauvegardes, format d'export ou d'import ;
- limite connue ou précaution (« sauvegardez avant… »).

**Pas d'entrée** pour : refactorisation, tests, outillage, dépendances sans effet visible,
documentation développeur, plans et `LOG.md`.

En cas de doute, la question est : « Un utilisateur qui installe cette version le
remarquera-t-il ? » Si oui, une entrée.

## Comment

1. **Lire** la section `## Non publié` de `CHANGELOG.md` : l'entrée existe peut-être déjà (une
   branche précédente non publiée a pu toucher la même chose). Corriger plutôt qu'ajouter.
2. **Écrire** sous `## Non publié`, dans la même branche que le changement :
   - en français, pour l'utilisateur : ce qu'il voit ou peut faire, pas le code ;
   - les noms de l'interface tels qu'ils s'affichent, en anglais et en italique quand c'est
     un chemin : *Settings > About > Check for updates* ;
   - une ligne par changement, au présent, en commençant par ce qui change ;
   - rangée sous une sous-section `###` par thème : celles qui existent déjà dans la section, ou
     `### Nouveautés`, `### Améliorations`, `### Corrections`, `### À savoir` ;
   - **Nouveau** en gras devant une fonctionnalité qui n'existait pas dans la dernière version
     publiée.
3. **Ne jamais toucher** une section `## v<version>` déjà publiée : une erreur de notes se
   corrige dans la release GitHub et dans la section « Non publié » suivante si elle concerne
   les utilisateurs.
4. **Vérifier** avant de fusionner que chaque commit `feat` ou `fix` de la branche est couvert
   ou n'a pas d'effet visible :
   ```bash
   git log --no-merges --format='%s' main..HEAD | grep -E '^(feat|fix)'
   ```

## Exemple

```markdown
## Non publié

### Nouveautés

- **Nouveau** : le classement s'exporte en CSV depuis *Ranking > Export*.

### Corrections

- Un jeu renommé garde sa place dans la liste de souhaits.
```

## Règles

- La section `## Non publié` existe toujours, même vide : c'est là qu'on écrit.
- Elle devient `## v<version>` seulement à la préparation d'une version (skill
  [prepare-release](../prepare-release/SKILL.md)).
- Le texte est la vérité pour l'utilisateur : ne rien y annoncer qui n'est pas livré et vérifié
  (règle 7 d'`AGENTS.md`).
