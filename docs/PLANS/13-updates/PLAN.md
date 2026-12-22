# Plan 13 : Mises à jour depuis GitHub

> Plan validé par le propriétaire le 2026-12-22. Il livre les
> exigences **APP-08 à APP-10** de [PRODUCT.md](../../PRODUCT.md#app--lapplication), à ✅
> depuis la fin du plan, le 2026-12-23.
>
> Numéroté 13 mais mené **avant le plan 12** (synchronisation), sur décision du propriétaire du
> 2026-12-22 : la v0.3.0, première version publiée, attend ce plan, pour que ses utilisateurs
> reçoivent les versions suivantes sans tout réinstaller à la main.

## Objectif

Qu'une version installée de NextGame sache qu'une version plus récente existe, et l'installe
sans passer par un site : **seules les releases GitHub du dépôt** servent de source.

Origine : discussion du 2026-12-22 avec le propriétaire. Ses choix :

1. v0.3.0 attend ce plan : seule une version qui contient déjà la mise à jour peut se mettre à
   jour, et la v0.3.0 est la première que des utilisateurs installeront ;
2. un bouton « Check for updates » dans Settings ;
3. une recherche automatique au démarrage, en option, **désactivée par défaut**.

## Exigences livrées

APP-08, APP-09, APP-10.

## Dépendances

Aucun plan. La branche `chore/release-0.3.0` (version 0.3.0 et `CHANGELOG.md`)
sera reprise après ce plan, et son `CHANGELOG.md` complété.

## Conception

### Le mécanisme : le plugin updater de Tauri

- `tauri-plugin-updater` lit un fichier `latest.json` à une adresse fixe :
  `https://github.com/SamGVanN/NextGame/releases/latest/download/latest.json`. GitHub ne
  sert à cette adresse que la **dernière release publiée** (ni brouillon, ni préversion) : le
  circuit actuel « brouillon, relecture, publication » reste celui qui décide de ce que les
  utilisateurs reçoivent.
- Le plugin compare les versions, télécharge l'installateur de la plateforme, **vérifie sa
  signature** avec la clé publique embarquée dans l'application, puis l'installe. Un fichier
  non signé ou modifié est refusé.
- Cette signature est propre au plugin, gratuite, et ne remplace pas la signature de code de
  Windows ou macOS : SmartScreen et Gatekeeper continuent d'avertir à la première installation.
- `tauri-plugin-process` relance l'application après l'installation.
- Aucun appel HTTP de l'interface : c'est le plugin, côté Rust, qui contacte GitHub. La liste
  des URL de `capabilities/default.json` (plugin HTTP) ne change pas ; le lien vers la page des
  releases s'ajoute à celle du plugin opener.

### La clé de signature

- Générée une fois par le propriétaire : `npx tauri signer generate -w <chemin>/nextgame.key`,
  avec un mot de passe.
- Clé **publique** : dans `tauri.conf.json` (`plugins.updater.pubkey`), donc dans le dépôt.
- Clé **privée** et mot de passe : uniquement dans les secrets GitHub du dépôt
  (`TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`) et dans un gestionnaire de
  mots de passe du propriétaire. Jamais dans le dépôt.
- **Perdre la clé privée empêche toute mise à jour des copies installées** : il faudrait
  réinstaller à la main. C'est écrit dans [development.md](../../DEVELOPMENT/development.md).

### Le workflow de release

Dans [release.yml](../../../.github/workflows/release.yml) :

- `bundle.createUpdaterArtifacts: true` (dans `tauri.conf.json`) et les deux secrets passés à
  `tauri-action` : chaque installateur reçoit sa signature `.sig`, et `latest.json` est joint à
  la release ;
- `updaterJsonPreferNsis: true` : sous Windows, la mise à jour passe par l'installateur NSIS
  (`-setup.exe`), installé pour l'utilisateur seul, sans droits d'administrateur ;
- les notes de la release viennent de la section de la version dans `CHANGELOG.md`, lue par le
  workflow ; `generateReleaseNotes: false` (les notes de GitHub ne listent que les pull
  requests, et les branches sont fusionnées en local).

Un secret manquant arrête le workflow avec un message : une release sans `latest.json` ne
mettrait plus personne à jour.

### Couches

| Couche | Ajout |
|---|---|
| `application/ports/` | `UpdateChecker` : `check()` rend `null` (à jour) ou une `AvailableUpdate` (version, `install(onProgress)`). |
| `application/ports/` | `UpdatePreferences` : `load()` et `save()` de `{ checkAtStartup: boolean }`. |
| `application/use-cases/` | `checkForUpdate`, `installUpdate` (sauvegarde automatique, puis installation), `getUpdatePreferences`, `saveUpdatePreferences`. |
| `infrastructure/updater/` | `TauriUpdateChecker`, sur `check()` de `@tauri-apps/plugin-updater` et `relaunch()` de `@tauri-apps/plugin-process`, passés en paramètres pour les tests. |
| `infrastructure/settings/` | `StoreUpdatePreferences` : clé `updates` de `settings.json`, à côté de `apiAccess`, vérifiée par Zod ; absente → `checkAtStartup: false`. Un fichier abîmé sur cette clé ne touche pas aux clés d'API. |
| `composition-root.ts` | Branche les deux adaptateurs. |
| `presentation/` | Section « About » de Settings ; message au démarrage. |
| `src-tauri/` | Plugins `updater` et `process` dans `main.rs`, permissions dans `capabilities/default.json`, `plugins.updater` dans `tauri.conf.json`. |

Rien dans `domain/` : la comparaison des versions est faite par le plugin.

### Interface

Settings, section **About**, sous la version :

- bouton **Check for updates** ; pendant la recherche, il est désactivé et dit qu'il cherche ;
- résultats :
  - à jour : « NextGame 0.3.0 is up to date. » ;
  - version disponible : son numéro, un lien **What's new** vers sa release GitHub, et le
    bouton **Install and restart** ;
  - échec (pas d'Internet, GitHub injoignable, fichier refusé) : la cause, et quoi faire :
    réessayer plus tard, ou télécharger la version depuis la page des releases (lien) ;
- case à cocher **Check for updates when NextGame starts**, décochée par défaut, enregistrée
  dès qu'on la coche.

Au démarrage, si la case est cochée, la recherche se fait en arrière-plan, sans retarder
l'ouverture :

- version disponible : un message non bloquant « NextGame X is available », avec un bouton qui
  ouvre Settings ;
- à jour : rien ;
- échec : un message non bloquant qui donne la cause et dit que la recherche peut être relancée
  depuis Settings. L'erreur n'est jamais cachée (principe « aucune erreur n'est cachée »).

Installation (**Install and restart**) :

1. confirmation : « NextGame will back up your library, download version X, then restart. » ;
2. sauvegarde automatique de la bibliothèque (le service existant, comme avant un import) ;
   si elle échoue, rien n'est installé et le message le dit ;
3. téléchargement, avec sa progression ;
4. installation, puis relance. Sous Windows, l'installateur ferme l'application lui-même.

Au redémarrage, la copie de la base avant migration (DON-05) protège toujours les données.

### Journalisation

Un échec de recherche ou d'installation est montré à l'utilisateur avec quoi faire : il est
journalisé en Information, avec sa cause. Un échec que l'interface ne peut pas montrer reste en
Warning ou Error.

### Documentation à mettre à jour

- [PRODUCT.md](../../PRODUCT.md) : principe « Local et hors ligne d'abord », APP-08 à APP-10.
- [architecture.md](../../REFERENCE/architecture.md) : tableau des plugins (`updater`,
  `process`).
- [data-safety.md](../../DEVELOPMENT/data-safety.md) : clé `updates` de `settings.json`,
  sauvegarde avant installation.
- [development.md](../../DEVELOPMENT/development.md) (skill `update-developer-docs`) : clé de
  signature, secrets, `CHANGELOG.md`, et comment tester une mise à jour en local.
- Les nouvelles dépendances passent par le skill `dependency-compatibility` (versions npm et
  Rust alignées).

## Hors périmètre

- Installation automatique sans confirmation, ou en arrière-plan.
- Canal de préversions (bêta) : les préversions GitHub ne sont jamais proposées.
- Revenir à une version précédente depuis l'application.
- Signature de code Windows ou macOS (certificats payants).
- Afficher le contenu des notes de version dans l'application : le lien **What's new** ouvre
  la release.

## Critères d'acceptation

- [x] `checkForUpdate`, `installUpdate` et les préférences sont couverts par des tests (à jour,
      disponible, échec de recherche, échec de la sauvegarde avant installation, échec du
      téléchargement) ; `npm run test:coverage` passe.
- [x] `StoreUpdatePreferences` : clé absente → désactivé ; clé abîmée → erreur nommant le champ,
      sans toucher aux clés d'API ; vérifié par test.
- [x] La section About de Settings montre le bouton, la case (décochée sur une installation
      neuve) et chacun des trois résultats ; vérifié par tests de composants.
- [x] La case décochée, aucun appel au plugin au démarrage ; cochée, un appel, sans retarder
      l'ouverture ; vérifié par test.
- [x] Le workflow s'arrête avec un message si un secret de signature manque ; vérifié en lisant
      le workflow et en exécutant en local son étape de vérification sans secret, et par une
      exécution sur GitHub avec les secrets.
- [x] Une release brouillon produite par le workflow contient `latest.json`, une signature
      `.sig` par installateur, et ses notes viennent de `CHANGELOG.md` ; vérifié sur GitHub.
- [x] Mise à jour de bout en bout sous Windows : une version installée trouve une version plus
      récente servie par un `latest.json` local (point d'accès de test), l'installe après la
      sauvegarde, redémarre, et la bibliothèque est intacte ; essai du propriétaire, noté dans le
      LOG.
- [x] Un installateur dont la signature ne correspond pas est refusé avec un message ; essai du
      propriétaire, noté dans le LOG.
- [x] Documentation listée plus haut à jour ; APP-08 à APP-10 à ✅ dans PRODUCT.md.
- [x] `npm run check`, `npm run test:coverage`, `npm run build` et `cargo test` passent.

## Risques

- **Perte de la clé privée** : plus aucune mise à jour possible pour les copies installées.
  Parade : la clé est rangée dans un gestionnaire de mots de passe dès sa création.
- **Installation MSI puis mise à jour NSIS** sous Windows : un utilisateur qui a installé le
  `.msi` pourrait se retrouver avec deux entrées dans la liste des programmes. À vérifier
  pendant le plan ; si c'est le cas, la release ne propose plus que l'installateur NSIS.
- **Linux et macOS** : le plugin met à jour `.AppImage`, `.deb`, `.rpm` et l'application
  macOS, mais ce n'est pas vérifié ici (seul Windows est vérifié, APP-01). Le LOG le dit.
- **Premier essai réel** : la vraie chaîne GitHub ne peut être essayée qu'entre deux versions
  publiées (0.3.0 puis 0.3.1). D'ici là, l'essai de bout en bout passe par un `latest.json`
  local.

## Changements de périmètre

| Date | Changement | Raison |
|---|---|---|
| 2026-12-22 | `requireSignedVersion: true` dans la configuration du plugin : une signature doit nommer la version annoncée par `latest.json`. | Empêche de forcer une ancienne version signée (retour en arrière). Possible dès la première version publiée : la CLI 2.13.0 du projet enregistre la version dans la signature (depuis la 2.12.0). Précise APP-10, sans changer l'exigence. |
| 2026-12-22 | `createUpdaterArtifacts` passe dans `src-tauri/tauri.updater.conf.json`, ajouté par le workflow seul, au lieu de `tauri.conf.json`. | Un build local n'a pas besoin de la clé privée. |
| 2026-12-22 | Le `CHANGELOG.md` entre dans le projet avec ce plan, avec une règle d'`AGENTS.md` et un skill pour le tenir à jour à chaque changement visible ; un skill prépare une version (version, `CHANGELOG.md`). | Demandé par le propriétaire le 2026-12-22 : le workflow lit les notes de version dans `CHANGELOG.md`, qui doit donc être tenu à jour. |
| 2026-12-22 | Le critère « le workflow s'arrête si un secret manque » se vérifie en exécutant en local l'étape du workflow sans secret, et non par une exécution sur GitHub sans secret. | Validé par le propriétaire le 2026-12-22 : l'essai sur GitHub obligerait à retirer un secret puis à le remettre. |
