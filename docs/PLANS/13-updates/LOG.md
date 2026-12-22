# Plan 13 — Journal

> Plan en cours (🚧). Ce journal est complété à chaque session ; il ne dit que ce qui a été
> vérifié.

## Résumé

Session du 2026-12-22 : le code est écrit et testé (recherche, installation après sauvegarde,
préférence au démarrage, section About de Settings), le workflow signe les installateurs et
joint `latest.json`, et les notes de release viennent de `CHANGELOG.md`, tenu à jour par une
règle d'`AGENTS.md` et deux skills (`update-changelog`, `prepare-release`). La clé de signature
est créée et dans les secrets GitHub ; la mise à jour de bout en bout et le refus d'une
mauvaise signature sont vérifiés en local sous Windows. Il reste les essais sur GitHub.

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
- [ ] Documentation et PRODUCT.md — documentation à jour (PRODUCT.md, architecture.md,
      data-safety.md, development.md, git.md, AGENTS.md, plans) ; APP-08 à APP-10 restent ⏳
      jusqu'aux essais réels.
- [x] Vérifications — `npm run check` (svelte-check 0 erreur, 85 fichiers, 1217 tests),
      `npm run test:coverage` (100 %), `npm run build`, `cargo test` (5 tests) passent le
      2026-12-22. À relancer avant la fusion.

## Écarts avec le plan

- `requireSignedVersion: true`, et `createUpdaterArtifacts` déplacé dans
  `src-tauri/tauri.updater.conf.json` : voir « Changements de périmètre » du PLAN.md.
- `CHANGELOG.md`, la règle 10 d'`AGENTS.md` et les skills `update-changelog` et
  `prepare-release` : demandés par le propriétaire pendant le plan (même section).
- Clé de signature créée par le propriétaire le 2026-12-22 (`npx tauri signer generate`) ; sa
  clé publique, d'identifiant minisign `5A49D22FB21460AF`, est dans `tauri.conf.json`, et son
  format est vérifié par `tauri-config.spec.ts`.
- Les notifications ont deux nouveautés pour l'interface des mises à jour : un message qui mène
  à une page de l'application (il reste jusqu'à ce qu'on le ferme ou le suive), et
  `report`/`show` pour afficher dans la page une erreur décrite et journalisée une seule fois.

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

## Reste à faire

1. ~~Secrets GitHub~~ : `TAURI_SIGNING_PRIVATE_KEY` et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
   ajoutés par le propriétaire le 2026-12-22 (`gh secret list`).
2. ~~Essais sur GitHub~~ : faits le 2026-12-22 (voir les critères).
3. APP-08 à APP-10 à ✅, LOG complet, tableau d'avancement à ✅, fusion avec l'accord du
   propriétaire.
4. Puis la v0.3.0 avec le skill `prepare-release` ; la branche `chore/release-0.3.0` est
   remplacée par ce travail et peut être supprimée.

## Suites

- Dans `latest.json`, les URL des installateurs sont celles de l'API GitHub
  (`https://api.github.com/repos/SamGVanN/NextGame/releases/assets/<id>`), pas
  `releases/download/…` : c'est ce qu'écrit tauri-action. Le plugin les télécharge avec
  `Accept: application/octet-stream` (source de `tauri-plugin-updater` 2.14.1), ce que l'API
  demande pour renvoyer le fichier. Non encore vu en vrai : la première mise à jour depuis
  GitHub (0.2.1 installée depuis le brouillon → 0.3.0 publiée) le vérifiera.
- Une installation faite avec le `.msi` puis mise à jour par l'installateur NSIS pourrait
  laisser deux entrées dans la liste des programmes de Windows (risque du plan). Non vérifié :
  l'essai de bout en bout partait d'une installation NSIS (une seule entrée après la mise à
  jour). Les notes de release recommandent déjà le `-setup.exe`.
