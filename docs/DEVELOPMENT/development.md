# Environnement de développement — NextGame

Ce guide dit comment installer, lancer et construire NextGame. Le déroulement des plans est
décrit dans [docs/PLANS/README.md](../PLANS/README.md).

## Prérequis

| Outil | Minimum | Sert à |
|---|---|---|
| Node.js | 22.12+ en 22.x, 24.x ou 26+ (ni 23 ni 25) | SvelteKit, Vite, Vitest |
| npm | 10 | Dépendances et scripts |
| Rust (stable) + cargo | 1.94 | Fenêtre Tauri, plugin SQL |
| Dépendances système Tauri | — | WebView, éditeur de liens (build desktop uniquement) |

Node et npm sont déclarés dans `package.json` (`engines`), Rust dans `src-tauri/Cargo.toml`
(`rust-version`, imposé par `tauri-plugin-sql` et `sqlx`). Une installation plus ancienne se
met à jour avec `rustup update stable`. Le typecheck, les tests et le build
du frontend **fonctionnent sans Rust** ; Rust ne sert qu'à lancer ou construire l'application
de bureau.

### Windows

- **Microsoft C++ Build Tools**, charge de travail « Développement desktop en C++ ». Sans eux,
  Rust échoue avec `linker 'link.exe' not found` :
  ```powershell
  winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
  ```
- **WebView2** : déjà présent sur Windows 10 (1803+) et Windows 11.
- Dans Git Bash, la commande `link` de coreutils peut masquer celle de Visual Studio : en cas
  de doute, lancer `cargo` ou `npm run tauri` depuis PowerShell.

### Linux — Fedora

```bash
sudo dnf install webkit2gtk4.1-devel gtk3-devel \
  libappindicator-gtk3-devel librsvg2-devel openssl-devel \
  curl wget file
sudo dnf group install "c-development"
```

### Linux — Debian / Ubuntu

```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

### macOS

```bash
xcode-select --install
```

### Installer Rust

```bash
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
source "$HOME/.cargo/env"   # ou redémarrer le terminal
rustup default stable
```

Sous Windows, utiliser `rustup-init.exe` (https://rustup.rs).

### Vérifier l'installation

```bash
node -v          # v22.12 ou plus
npm -v           # v10 ou plus
rustc --version  # 1.94 ou plus
cargo --version
npx tauri info   # signale les dépendances système manquantes
```

## Première installation

```bash
npm install
```

Le script `prepare` lance `svelte-kit sync`, qui génère `.svelte-kit/tsconfig.json` dont
dépend `tsconfig.json`. Sans lui, le typecheck et les tests échouent.

## Lancer en développement

```bash
npm run tauri dev
```

Démarre Vite sur <http://localhost:5173> (via `beforeDevCommand`) et ouvre la fenêtre NextGame.
Le frontend se recharge à chaud ; une modification Rust déclenche une recompilation.

Pour travailler sur l'interface sans la fenêtre (les API Tauri ne sont alors pas disponibles) :

```bash
npm run dev
```

## Vérifications

```bash
npm run typecheck      # svelte-kit sync && svelte-check (fichiers .ts et .svelte, avertissements bloquants)
npm run test           # vitest run
npm run test:coverage  # tests + couverture (100 % exigé sur le classement)
npm run check          # typecheck + tests
npm run test:watch     # mode watch
npm run test:ui        # interface Vitest
```

Elles doivent passer avant chaque commit et ne demandent pas Rust.

> **Windows : Vitest et la lettre de lecteur.** Si le terminal est ouvert sur `d:\...` (minuscule,
> cas du terminal VS Code), Vitest plante avec `Cannot read properties of undefined (reading
> 'config')`. Ouvrir le dossier avec la lettre en majuscule (`cd D:\...`) corrige le problème.

## Base de données : changer le schéma

Le schéma est dans `src/infrastructure/database/schema.ts`. Après une modification :

```bash
npm run db:generate    # drizzle-kit écrit une migration SQL dans src/infrastructure/database/migrations/
```

Puis déclarer le nouveau fichier dans `src-tauri/src/migrations.rs` (le plugin SQL l'applique au
démarrage de l'application) ; les tests des repositories appliquent les mêmes fichiers. Une
migration de données s'écrit à la main : `npx drizzle-kit generate --custom --name <nom>`.
Une migration déjà livrée ne se modifie jamais.

## Build

### Frontend seul

```bash
npm run build        # vite build -> build/
```

Produit les fichiers statiques que Tauri embarque. C'est le moyen le plus rapide de vérifier
que le code SvelteKit et TypeScript compile.

### Application de bureau complète

```bash
npm run tauri build
```

Tauri lance `beforeBuildCommand` (`npm run build`), compile Rust puis crée les installateurs.
Le premier build Rust compile toutes les dépendances et prend plusieurs minutes.

Pour vérifier que Rust compile sans créer d'installateur :

```bash
npm run tauri build -- --no-bundle
```

Pour un build non optimisé plus rapide :

```bash
npm run tauri build -- --debug
```

### Fichiers produits

| Produit | Emplacement |
|---|---|
| Frontend | `build/` |
| Binaire | `src-tauri/target/release/nextgame` |
| Paquets Linux | `src-tauri/target/release/bundle/deb/`, `rpm/`, `appimage/` |
| Application macOS | `src-tauri/target/release/bundle/macos/`, `dmg/` |
| Installateurs Windows | `src-tauri/target/release/bundle/msi/`, `nsis/` |

> Le build desktop embarque le frontend indiqué par `build.frontendDist` dans
> `src-tauri/tauri.conf.json`. Il doit pointer vers `../build`, comme `@sveltejs/adapter-static`.

## Publier une version

Le workflow GitHub Actions [release.yml](../../.github/workflows/release.yml) construit les
installateurs Windows, Linux et macOS (Apple Silicon et Intel) et les joint à une release
GitHub **en brouillon**. Rien n'est publié sans une relecture sur GitHub.

1. **Monter la version et écrire ses notes** (skill
   [prepare-release](../../.claude/skills/prepare-release/SKILL.md)) : la même version dans
   `package.json`, `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml` (`Cargo.lock` suit au
   prochain build Rust), et la section « Non publié » de [CHANGELOG.md](../../CHANGELOG.md)
   devient `## v<version>`. Vérifier avec :
   ```bash
   node scripts/check-release-version.mjs
   node scripts/release-notes.mjs <version>
   ```
2. **Lancer le workflow**, au choix :
   - automatiquement, en poussant un tag `v<version>` sur le commit à livrer (en principe
     `main`) :
     ```bash
     git tag v0.2.0
     git push origin v0.2.0
     ```
   - à la main : GitHub > *Actions* > *Release* > *Run workflow*, en choisissant la branche.
     Le tag `v<version>` sera créé sur ce commit à la publication de la release.
3. **Relire puis publier** la release brouillon : GitHub > *Releases* > *Edit* > *Publish
   release*. Vérifier qu'elle contient `latest.json` et un fichier `.sig` par installateur :
   **dès la publication, les copies installées peuvent se mettre à jour** (*Settings > About >
   Check for updates*). Un brouillon n'est jamais proposé.

Le dépôt GitHub doit rester **public** : les copies installées lisent
`releases/latest/download/latest.json` et téléchargent les installateurs sans être connectées.
Sur un dépôt privé, GitHub répond 404 et toute recherche de mise à jour échoue (constaté avec la
v0.3.0, voir le [LOG du plan 13](../PLANS/13-updates/LOG.md)).

Le workflow commence par le job *Vérifier*, qui arrête tout si :

- les trois versions diffèrent, ou si le tag poussé n'est pas `v` suivi de la version ;
- une release `v<version>` est déjà publiée : il faut monter la version ;
- `CHANGELOG.md` n'a pas de section `## v<version>`, ou la section « Non publié » n'est pas
  vide ;
- les secrets de signature ou la clé publique (`plugins.updater.pubkey` de `tauri.conf.json`)
  manquent ;
- `npm run check` ou `npm run test:coverage` échoue.

Relancer le workflow pour une version encore en brouillon remplace les installateurs de ce
brouillon.

Les installateurs ne sont pas signés pour Windows ni macOS : SmartScreen et Gatekeeper
avertissent à l'installation. La marche à suivre est dans le texte de chaque release.

### Clé de signature des mises à jour

Les mises à jour (plan 13) ne s'installent que si l'installateur est signé avec la clé privée
de NextGame, dont la clé publique est dans `src-tauri/tauri.conf.json`
(`plugins.updater.pubkey`). Cette signature est gratuite et propre au plugin updater de Tauri ;
elle ne remplace pas la signature de code de Windows ou macOS.

- **Créée une seule fois** par le propriétaire du projet :
  ```bash
  npx tauri signer generate -w ~/.tauri/nextgame.key
  ```
  La commande demande un mot de passe, puis écrit `nextgame.key` (clé privée) et
  `nextgame.key.pub` (clé publique).
- **Clé publique** : le contenu de `nextgame.key.pub` va dans `plugins.updater.pubkey`.
- **Clé privée et mot de passe** : dans les secrets du dépôt GitHub (*Settings > Secrets and
  variables > Actions*), `TAURI_SIGNING_PRIVATE_KEY` (le contenu de `nextgame.key`) et
  `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, et dans un gestionnaire de mots de passe. **Jamais dans
  le dépôt.**
- **Perdre la clé privée empêche toute mise à jour des copies installées** : il faudrait
  changer de clé publique et réinstaller NextGame à la main partout.

Seul le workflow signe : il ajoute `src-tauri/tauri.updater.conf.json`
(`createUpdaterArtifacts`) à la configuration. Un `npm run tauri build` local n'a pas besoin de
la clé, et ne produit pas d'artefacts de mise à jour.

### Essayer une mise à jour en local

La vraie chaîne ne s'essaie qu'entre deux versions publiées. Pour l'essayer avant, sous
Windows :

0. Les versions d'essai partagent le dossier de données de NextGame installé : copier
   `%APPDATA%\com.nextgame.app` à part avant. Choisir des numéros inférieurs à la prochaine
   vraie version (par exemple `0.2.0` → `0.2.1` avant une `0.3.0`), pour qu'elle s'installe
   ensuite normalement.
1. Écrire le point d'accès local dans un fichier, par exemple `local-endpoint.conf.json` hors du
   dépôt :
   ```json
   {"plugins":{"updater":{"endpoints":["http://localhost:8000/latest.json"],"dangerousInsecureTransportProtocol":true}}}
   ```
2. Construire et installer la version « ancienne ». Elle n'a pas besoin de la clé :
   ```bash
   npm run tauri build -- --config chemin/vers/local-endpoint.conf.json --bundles nsis
   ```
   Garder son `-setup.exe` ailleurs : la construction suivante l'écrase.
3. Monter la version dans les fichiers qui la portent, sans commiter. Puis construire la version
   « nouvelle » avec la clé dans l'environnement (PowerShell : `$env:TAURI_SIGNING_PRIVATE_KEY =
   Get-Content <clé> -Raw`, et le mot de passe saisi avec `Read-Host -AsSecureString`) :
   ```bash
   npm run tauri build -- --config src-tauri/tauri.updater.conf.json --config chemin/vers/local-endpoint.conf.json --bundles nsis
   ```
   La sortie doit lister le `-setup.exe` et son `.sig`. Retirer ensuite les deux variables et
   remettre la version (`git checkout --` des fichiers de version).
4. Dans un dossier servi sur le port 8000 (`python -m http.server 8000`), mettre le
   `-setup.exe` et un `latest.json` : la version, l'URL de l'installateur sur le même serveur,
   et le contenu de son `.sig` sous `platforms.windows-x86_64` (format :
   [documentation du plugin](https://v2.tauri.app/plugin/updater/#static-json-file)).
5. Dans la version installée : *Settings > About > Check for updates*, puis *Install*.
6. Refus d'une signature : signer une copie de l'installateur avec une clé jetable
   (`npx tauri signer generate -w jetable.key -p essai --ci`, puis `npx tauri signer sign -f
   jetable.key -p essai --app-version <version annoncée> <installateur>`), l'annoncer dans
   `latest.json` avec une version plus haute : NextGame doit refuser sans rien installer.
7. Réinstaller ensuite une vraie version : celle d'essai cherche ses mises à jour sur
   `localhost`.

`dangerousInsecureTransportProtocol` n'est que dans la configuration d'essai : celle du dépôt
n'accepte que `https` (vérifié par `tauri-config.spec.ts`).

## Dépannage

| Symptôme | Solution |
|---|---|
| `linker 'link.exe' not found` (Windows) | Installer les C++ Build Tools (voir plus haut). |
| `webkit2gtk-4.1: not installed` | Installer les dépendances Linux de votre distribution. |
| `rustc: not installed` ou `cargo: command not found` | Installer Rust avec `rustup`, puis redémarrer le terminal. |
| `rustc 1.xx is not supported by the following packages` | Rust trop ancien : `rustup update stable` (1.94 minimum). |
| `failed to run 'cargo metadata'` | Cargo n'est pas dans le `PATH` du terminal. Si `rustc --version` répond dans un terminal neuf, le terminal en cause a été ouvert avant l'installation de Rust (cas de VS Code, qui ne relit le `PATH` qu'au redémarrage complet) : fermer toutes les fenêtres de VS Code, ou recharger le `PATH` dans le terminal (PowerShell) avec `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`. Sinon, corriger l'installation de Rust. |
| `The frontendDist configuration is set to "../build" but this path doesn't exist` | Lancer `npm run build`, ou `npm run tauri build` qui le fait. |
| `Cannot find base config file "./.svelte-kit/tsconfig.json"` | Lancer `npm install` (ou `npx svelte-kit sync`). |
| Build qui échoue sur `src-tauri/icons/icon.png` manquant | Générer les icônes : `npx tauri icon chemin/vers/icone.png` (1024×1024 minimum). |
| Outil d'empaquetage manquant (`rpmbuild`, `dpkg-deb`, `linuxdeploy`) | Vérifier la compilation avec `--no-bundle`, ou limiter les cibles : `npm run tauri build -- --bundles deb`. |
| Fenêtre blanche en production | Vérifier `build.frontendDist` et que `npm run build` a réussi. |
| Fenêtre blanche avec `npm run tauri dev` | Vérifier que Vite écoute sur le port 5173 et que `build.devUrl` correspond. |
