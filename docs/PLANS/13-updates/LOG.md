# Plan 13 — Journal

> Plan terminé (✅) le 2026-12-23. Ce journal ne dit que ce qui a été vérifié.

## Résumé

Session du 2026-12-22 : le code est écrit et testé (recherche, installation après sauvegarde,
préférence au démarrage, section About de Settings), le workflow signe les installateurs et
joint `latest.json`, et les notes de release viennent de `CHANGELOG.md`, tenu à jour par une
règle d'`AGENTS.md` et deux skills (`update-changelog`, `prepare-release`). La clé de signature
est créée et dans les secrets GitHub ; la mise à jour de bout en bout et le refus d'une
mauvaise signature sont vérifiés en local sous Windows, et le workflow a produit une release
brouillon signée (v0.2.1, installée par le propriétaire depuis GitHub). Le 2026-12-23, la
v0.3.0 publiée a été trouvée et installée depuis GitHub par ces copies 0.2.1, sous Windows et
sous Linux (AppImage), une fois le dépôt rendu public (voir « Vérification finale »).

## Critères d'acceptation

- [x] Use cases couverts — vérifié par `src/tests/application/use-cases/updates.spec.ts` (à
      jour, version disponible, échec de recherche, échec de la sauvegarde : rien n'est
      téléchargé, échec de l'installation : pas de redémarrage, la sauvegarde reste ;
      préférences lues, enregistrées, refusées si mal formées, remplaçant des préférences
      abîmées) et par `npm run test:coverage` (100 % partout, 1680 instructions).
- [x] `StoreUpdatePreferences` — vérifié par `store-update-preferences.spec.ts` : clé absente →
      `checkAtStartup: false` ; clé abîmée → `ValidationError` nommant `updates.checkAtStartup`,
      clés d'API toujours lisibles ; les deux dépôts partagent un seul Store (une ouverture, les
      deux clés écrites).
- [x] Section About — vérifié par `SettingsPage.spec.ts`, « Settings page: updates » : case
      décochée sur une installation neuve puis enregistrée, choix relu, « à jour », recherche en
      cours (bouton désactivé), version disponible avec « What's new » (page de la version) et
      installation après confirmation (sauvegarde, installation, redémarrage), progression en
      pourcentage, sans pourcentage, puis installation ; échec avec cause, quoi faire et lien vers
      les releases (journalisé en info) ; installateur refusé pour sa signature, version encore
      installable.
- [x] Démarrage — vérifié par `AppRoot.spec.ts` : sans la case, aucun appel ; avec la case et
      une version disponible, un message qui mène à Settings ; avec une recherche qui ne répond
      jamais, la bibliothèque s'affiche quand même.
- [x] Workflow sans secret — critère modifié avec l'accord du propriétaire (voir « Changements
      de périmètre » du PLAN.md). L'étape « Signature des mises à jour configurée », extraite de
      `release.yml` et exécutée en local le 2026-12-22 : les deux secrets vides, ou seul le mot
      de passe vide → message `::error::Secrets … manquants : voir development.md…` et code 1.
      Avec les secrets : job *Vérifier* réussi sur GitHub (run 51190747128).
- [x] Release brouillon — run [51190747128](https://github.com/SamGVanN/NextGame/actions/runs/51190747128)
      du 2026-12-22, lancé à la main sur la branche d'essai `chore/release-0.2.1` (version
      0.2.1, jamais fusionnée) : les 5 jobs réussissent ; la release `v0.2.1` est en brouillon,
      pas en préversion. Elle contient `latest.json` et un `.sig` pour chaque artefact de mise à
      jour : `-setup.exe`, `.msi`, `.deb`, `.rpm`, `.AppImage` et les deux `.app.tar.gz` macOS
      (les `.dmg` n'en ont pas : macOS se met à jour par le `.app.tar.gz`). `latest.json` annonce
      0.2.1 pour 11 plateformes, chaque signature portant `version:0.2.1` ; `windows-x86_64`
      pointe vers le `-setup.exe` (`updaterJsonPreferNsis`). Les notes de la release sont la
      section `## v0.2.1` de `CHANGELOG.md`, suivies du tableau des installateurs.
- [x] Mise à jour de bout en bout sous Windows — essai du propriétaire le 2026-12-22, sur sa
      vraie installation (NSIS, par utilisateur, 0.2.0 avec sa bibliothèque ; dossier de
      données copié à part avant l'essai) :
      1. 0.2.0 d'essai construite avec `--bundles nsis` et un point d'accès local
         (`http://localhost:8000/latest.json`), sans clé (elle n'a pas à être signée), installée
         par-dessus la 0.2.0 ;
      2. 0.2.1 construite par le propriétaire avec la clé dans l'environnement : la CLI produit
         `NextGame_0.2.1_x64-setup.exe` et son `.sig`, dont le commentaire de confiance porte
         `version:0.2.1` (`requireSignedVersion`) ;
      3. `latest.json` servi en local ; *Settings > About > Check for updates* annonce 0.2.1,
         *Install* : sauvegarde `auto_2026-12-22T23-39-37.json` créée à la seconde du
         téléchargement (journal du serveur), installation passive, redémarrage seul ;
      4. après le redémarrage : *About* affiche 0.2.1, la bibliothèque est intacte (constat du
         propriétaire), Windows et `nextgame.exe` indiquent 0.2.1, une seule entrée NextGame
         dans la liste des programmes.
- [x] Signature refusée — essai du propriétaire le 2026-12-22 : le même installateur, renommé
      0.2.2 et signé avec une clé jetable (`tauri signer sign --app-version 0.2.2`, donc seule la
      clé est fausse), annoncé par `latest.json` ; *Install* télécharge l'installateur (journal du
      serveur) puis affiche « The downloaded installer was refused: it is not signed for
      NextGame. Nothing was installed. » ; pas de redémarrage, toujours 0.2.1. NextGame n'a pas
      de fichier de journal (console de la webview) : la journalisation en erreur est vérifiée
      par `describeError.spec.ts`, pas par cet essai.
- [x] Documentation et PRODUCT.md — documentation à jour (PRODUCT.md, architecture.md,
      data-safety.md, development.md avec la procédure d'essai telle qu'elle a été jouée,
      git.md, AGENTS.md, plans) ; APP-08 à APP-10 à ✅ le 2026-12-23, sur décision du
      propriétaire (voir « Écarts avec le plan »).
- [x] Vérifications — relancées le 2026-12-23 sur la branche, documents de clôture compris :
      `npm run check` (svelte-check 0 erreur, 85 fichiers de tests, 1219 tests), couverture
      100 % (1680 instructions, 885 branches, 640 fonctions, 1443 lignes), `npm run build`,
      `cargo test` (5 tests) passent.

## Écarts avec le plan

- `requireSignedVersion: true`, et `createUpdaterArtifacts` déplacé dans
  `src-tauri/tauri.updater.conf.json` : voir « Changements de périmètre » du PLAN.md.
- `CHANGELOG.md`, la règle 10 d'`AGENTS.md` et les skills `update-changelog` et
  `prepare-release` : demandés par le propriétaire pendant le plan (même section).
- Clé de signature créée par le propriétaire le 2026-12-22 (`npx tauri signer generate`) ; sa
  clé publique, d'identifiant minisign `5A49D22FB21460AF`, est dans `tauri.conf.json`, et son
  format est vérifié par `tauri-config.spec.ts`.
- APP-08 à APP-10 passent à ✅ avant la première mise à jour téléchargée depuis GitHub, sur
  décision du propriétaire du 2026-12-23 : toute la chaîne est vérifiée (essai local avec la
  vraie clé, release brouillon produite et signée par le workflow) sauf le téléchargement
  depuis l'URL de l'API GitHub écrite dans `latest.json` (voir « Suites »). Un défaut à cet
  endroit se corrigerait dans le `latest.json` de la release, sans changer l'application.
  Ce point a marché ; le défaut est venu d'ailleurs, du dépôt privé, corrigé sans changer
  l'application non plus (voir « Vérification finale »).
- Les notifications ont deux nouveautés pour l'interface des mises à jour : un message qui mène
  à une page de l'application (il reste jusqu'à ce qu'on le ferme ou le suive), et
  `report`/`show` pour afficher dans la page une erreur décrite et journalisée une seule fois.

## Vérification finale : 0.2.1 → 0.3.0 depuis GitHub

- 2026-12-23, v0.3.0 publiée (run [51199828954](https://github.com/SamGVanN/NextGame/actions/runs/51199828954),
  5 jobs réussis ; brouillon vérifié avant publication : `latest.json` à 0.3.0 pour 11
  plateformes, signatures `version:0.3.0`, `windows-x86_64` → `-setup.exe`).
- **Premier essai : échec.** Depuis la 0.2.1, *Check for updates* affichait « Could not look
  for a newer version ». Cause : le dépôt était **privé**. GitHub répond alors 404 à toute
  requête non connectée, `releases/latest/download/latest.json` compris, même pour une release
  publiée. Le plan supposait un dépôt public sans l'avoir vérifié.
- Le propriétaire a rendu le dépôt public le 2026-12-23 (en gardant l'historique tel quel).
  Vérifié sans être connecté : `latest.json` → 200, version 0.3.0 ; l'installateur Windows et
  l'AppImage, par les URL de l'API GitHub écrites dans `latest.json` avec
  `Accept: application/octet-stream`, → 200 (3,1 Mo et 83 Mo).
- **Windows** (poste du propriétaire, 0.2.1 installée depuis le brouillon) : la recherche
  annonce 0.3.0, l'installation la met en place ; sauvegarde `auto_2026-12-23T01-29-46.json`
  créée juste avant ; Windows et `nextgame.exe` indiquent 0.3.0 (vérifié sur le poste).
- **Linux** (Fedora 45, Wayland, AppImage importée avec GearLever) : mise à jour en 0.3.0
  depuis l'application (constat du propriétaire).
- `development.md` (« Publier une version ») dit désormais que le dépôt doit rester public.

## Vérifications

- Dépendances (skill `dependency-compatibility`) : `@tauri-apps/plugin-updater` 2.14.1 et
  `@tauri-apps/plugin-process` 2.4.0 (npm), `tauri-plugin-updater` 2.14.1 et
  `tauri-plugin-process` 2.4.0 (Rust), sur `@tauri-apps/api` 2.13.0 et `tauri` 2.13.0 ; les
  versions 3.0.0-alpha publiées ne sont pas prises. `npm audit` identique avant et après :
  9 en dev (1 critique, 1 haute, 6 modérées, 1 basse), 1 modérée en production, aucune
  introduite. `cargo check` sans avertissement une fois les plugins enregistrés.
- `requireSignedVersion` : la CLI enregistre la version dans la signature depuis
  `@tauri-apps/cli` 2.12.0 (changelog de la CLI) ; le projet est en 2.13.0.
- `--config src-tauri/tauri.updater.conf.json` : un fichier volontairement invalide passé ainsi
  depuis la racine est lu et fusionné (erreur `identifier: 5 is not of type "string"`), un
  chemin absent est refusé : le chemin du workflow est bon.
- `node scripts/release-notes.mjs 0.3.0` refuse tant que « Non publié » a des entrées
  (attendu : la version n'est pas encore préparée).
- Skill `update-developer-docs` : `check-docs-drift.mjs` → « No drift detected ».

## Après la fusion

- Secrets GitHub `TAURI_SIGNING_PRIVATE_KEY` et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` ajoutés
  par le propriétaire le 2026-12-22 (`gh secret list`).
- La v0.3.0 se prépare avec le skill `prepare-release`. La branche `chore/release-0.3.0`
  (version montée avant ce plan) est remplacée par ce travail et peut être supprimée ; la
  branche d'essai `chore/release-0.2.1`, poussée sur GitHub, ne se fusionne pas.
- La release `v0.2.1` reste en brouillon : le propriétaire l'a installée le 2026-12-23 depuis
  GitHub. Tant qu'aucune version n'est publiée, *Check for updates* y affiche « Could not
  fetch a valid release JSON from the remote » : attendu, GitHub n'a pas encore de
  `releases/latest`.

## Suites

- Dans `latest.json`, les URL des installateurs sont celles de l'API GitHub
  (`https://api.github.com/repos/SamGVanN/NextGame/releases/assets/<id>`) : c'est ce qu'écrit
  tauri-action. Elles marchent sans connexion à GitHub (vérification finale), mais l'API limite
  les requêtes anonymes (60 par heure et par adresse IP) : sans effet pour un usage personnel.
- Quand GitHub répond 404 (aucune release publiée, ou dépôt privé), l'échec de la recherche
  conseille de vérifier la connexion internet, ce qui ne s'applique pas à ces cas. Ils ne se
  produisent plus tant qu'une release est publiée et le dépôt public.
- Linux : le propriétaire a installé l'AppImage 0.2.1 du brouillon sous Fedora 45 (Wayland),
  importée avec GearLever, le 2026-12-23 : l'application marche sans réglage particulier
  (APP-01), et s'est mise à jour en 0.3.0 (vérification finale). macOS, `.deb` et `.rpm` :
  artefacts signés produits et listés dans `latest.json`, mise à jour non essayée.
- Une installation faite avec le `.msi` puis mise à jour par l'installateur NSIS pourrait
  laisser deux entrées dans la liste des programmes de Windows (risque du plan). Non vérifié :
  l'essai de bout en bout partait d'une installation NSIS (une seule entrée après la mise à
  jour). Les notes de release recommandent déjà le `-setup.exe`.
