# Phase 06 — Journal

Terminée le 2026-12-13 : les 6 critères sont vérifiés. Les essais dans l'application sont
reportés à la recette de la phase 09 (R06-1 à R06-3 du guide).

## Résumé

- L'interface démarre par la composition root (`startApplication`). Si elle ne peut pas
  démarrer, elle dit pourquoi et quoi faire : base impossible à ouvrir, ou page ouverte dans un
  navigateur.
- Une fois démarrée, elle affiche la navigation **Lists**, **Ranking**, **Settings**. Les pages
  sont vides pour l'instant.
- Des stores Svelte 5 (jeux, listes paramétrables, filtres, notifications) appellent les use
  cases et sont transmis aux pages par un contexte.
- Toute erreur d'un use case devient un toast qui dit ce qui s'est passé, quoi faire, et garde
  le message d'origine. Elle est journalisée en anglais.
- Sept composants de base, chacun testé, avec `@testing-library/svelte` et `happy-dom`.
- L'interface est en anglais : ses textes passent par un dictionnaire, prêt pour une traduction
  après la V1.

## Critères d'acceptation

- [x] Scénario « ouverture de l'application et navigation entre les trois pages » : R06-1 de
  la section Phase 06 du [guide de recette](../phase-09-recette/GUIDE.md). S'y ajoutent R06-2
  (bibliothèque impossible à ouvrir [dev]) et R06-3 (page ouverte dans un navigateur). Pour
  R06-2, le code de `tauri-plugin-sql` 2.7.0 (`src/wrapper.rs`) a été lu : il crée le dossier
  de l'application (`create_dir_all(app_config_dir)`), pas un sous-dossier. Une URL
  `sqlite:dossier-absent/nextgame.db` échoue donc bien à l'ouverture.
- [x] Aucun fichier de `src/presentation/` ou `src/routes/` n'importe `infrastructure/` :
  - test permanent `src/tests/architecture.spec.ts`, qui lit tous les `.ts` et `.svelte` de ces
    deux dossiers (imports, réexports, imports dynamiques) ;
  - `grep -rn "infrastructure" src/presentation src/routes --include=*.ts --include=*.svelte | grep -E "from|import"` :
    aucun résultat ;
  - contre-épreuve : un fichier temporaire `src/presentation/errors/tmpInfra.ts` qui importe
    `ConsoleLogger` fait échouer le test, avec le nom du fichier et de l'import ;
  - le build de production ne contient pas `__nextgame` (`grep -rl "__nextgame" build/` :
    0 fichier).
- [x] Une erreur simulée dans un use case s'affiche dans un toast :
  - `src/tests/presentation/components/AppRoot.spec.ts`, test « shows a simulated failure of
    a use case in a toast, with what to do and the cause ». C'est l'application réelle
    (`AppRoot` → `AppShell` → `ToastHost`) sur les vrais use cases, branchés sur les fakes
    en mémoire. Une page de test lance `moveGame`, et `failNext('saveAll')` le fait échouer ;
  - le toast (`role="alert"` dans la région « Notifications ») contient le message, l'action
    et la cause. Le log contient `Error shown to the user: Simulated saveAll failure`, et la
    liste affichée est inchangée ;
  - même chose pour une entrée refusée (`ValidationError`, rang 0) ;
  - contre-épreuve : si `attempt` relance l'erreur au lieu de l'afficher, les 2 tests échouent.
- [x] Chaque composant de base a son fichier de test, dans `src/tests/presentation/components/` :
  `Button.spec.ts` (4 tests), `Badge.spec.ts` (5), `Modal.spec.ts` (5), `Select.spec.ts` (5),
  `MultiSelect.spec.ts` (5), `Toast.spec.ts` (Toast 3, ToastHost 1), `ErrorMessage.spec.ts` (3).
  Les composants ajoutés ont aussi leurs tests : `NavBar.spec.ts` (6) et `AppRoot.spec.ts` (8).
- [x] Aucune syntaxe Svelte 4 :
  - `src/tests/architecture.spec.ts` lit tous les `.svelte` de `src/` et cherche `export let`,
    `$:`, les directives `on:`, `<slot`, `createEventDispatcher`, `$$props`, `$$restProps`,
    `beforeUpdate` et `afterUpdate` ;
  - chaque motif est testé sur un exemple, et du code Svelte 5 (`onclick`, `onclose`,
    `$props()`) n'est pas pris pour du Svelte 4 ;
  - contre-épreuve : un fichier temporaire `Tmp4.svelte` contenant `<slot />` fait échouer le
    test.
- [x] `npm run check` et `npm run build` passent (sortie plus bas).

## Écarts avec le PRD

- **Interface en anglais**, textes dans `src/presentation/i18n/` : changement de périmètre du
  2026-12-13. `coding-standards.md`, `architecture.md` et `domain-model.md` sont mis à jour.
  Les logs prennent le message d'origine de l'erreur, jamais le texte du dictionnaire : ils
  restent en anglais quand l'interface sera traduite.
- **`svelte-check` remplace `tsc --noEmit`** dans `npm run typecheck` : `tsc` ne lisait pas
  les fichiers `.svelte`. Les avertissements bloquent (`--fail-on-warnings`). Contre-épreuves :
  une erreur de type dans un `.svelte`, puis dans un `.ts`, fait échouer le typecheck.
- Composants que le PRD ne liste pas :
  - `AppRoot` : démarrage, ou écran d'erreur ;
  - `AppShell` : construction des stores, contexte, chargement initial ;
  - `NavBar`, `PageHeader`, `ToastHost`.
  Le contenu des pages est dans `src/presentation/pages/` ; les routes `/`, `/ranking` et
  `/settings` ne font que l'afficher.
- `composition-root.ts` : `startApplication()` et `isDesktopApp()` remplacent
  `exposeForDebugging()`.
  - `window.__nextgame` (développement seulement) est construit sur la même connexion que
    l'interface, et expose tous les use cases (`useCases`) au lieu des groupes `backups` et
    `metadata`.
  - Un échec du démarrage est journalisé (`Startup failed: …`), puis affiché : c'était une
    suite de la phase 04.
- Règles des notifications :
  - un toast d'erreur reste jusqu'à ce que l'utilisateur le ferme ; un succès ou une
    information disparaît après 4 s ;
  - une `ProviderError` n'est pas journalisée une seconde fois, car le fournisseur l'a déjà
    fait au niveau voulu ;
  - toute autre erreur affichée est journalisée en `error`, une `ValidationError` comprise.
    Elle peut venir d'une saisie, mais aussi d'une donnée abîmée ou d'un bug de l'interface,
    que l'utilisateur ne peut pas corriger.
- Le store des jeux relit les deux vues après chaque action, même après un échec, pour que
  l'écran corresponde toujours à la base. Il expose aussi les actions sur les jeux (add,
  update, delete, move, setOwned, setStatus), comme validé dans le plan.
- `vitest.config.ts` définit deux projets : `core` (Node, tests existants) et `presentation`
  (`happy-dom` et plugins SvelteKit). La couverture inclut les `.ts` de `src/presentation/`.
  Le choix est documenté dans [testing.md](../../DEVELOPMENT/testing.md).
- Historique : le commit du test d'architecture (`f44e17e`) précède celui de l'interface ;
  pris seul, son contrôle « au moins 20 fichiers » échoue. La branche passe `npm run check` à
  partir du commit suivant.

## Vérifications (2026-12-13)

Lancées depuis `d:\SamPerso\Repos\NextGame` (PowerShell), sur la branche
`phase/06-ui-foundation`.

`npm run check` :

```
COMPLETED 1441 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS
 Test Files  55 passed (55)
      Tests  722 passed (722)
```

`npm run test:coverage` (domaine, application, infrastructure et `.ts` de la présentation) :

```
Statements   : 100% ( 925/925 )
Branches     : 100% ( 462/462 )
Functions    : 100% ( 328/328 )
Lines        : 100% ( 799/799 )
```

`npm run build` : « Wrote site to "build" ✔ done ».

Dépendances (skill `dependency-compatibility`), toutes en développement :
- `@testing-library/svelte` 5.4.2 : peer `svelte` ^5, `vitest` et `vite` `*` ; il installe
  `@testing-library/dom` 10.4.2 et `@testing-library/svelte-core` 1.1.3 ;
- `happy-dom` 21.0.4 : Node ≥ 20 ;
- `svelte-check` 4.8.0 : peer `svelte` ^5, `typescript` ^5, Node ≥ 18 ;
- `npm audit` identique avant et après : 0 vulnérabilité en production, les 8 mêmes en dev
  (1 faible, 6 modérées, 1 élevée : `@sveltejs/kit`, serveur non embarqué avec
  `adapter-static`).

Skill `update-developer-docs` : `development.md` mis à jour (commande `typecheck`), contrôle
de dérive « No drift detected ».

`cargo` : non lancé, `src-tauri/` n'a pas changé. `npm run tauri dev` : non lancé, essais
reportés à la recette (R06-1 à R06-3).

## Suites

- La boîte de dialogue Rust d'échec de la copie avant migration est en français
  (`src-tauri/src/main.rs`, phase 04). Pour une V1 en anglais, elle est à traduire, et à
  prévoir dans la traduction après la V1 (elle ne passe pas par le dictionnaire).
- Les libellés français des énumérations (`PLAY_STATUS_LABELS`, `RELEASE_STATE_LABELS`,
  `GAME_MODE_LABELS`, phase 01) restent dans le domaine. L'interface utilise ceux du
  dictionnaire ; ils pourront servir au dictionnaire français, puis être retirés du domaine.
- Le guide de recette cite des libellés français dans les scénarios R04 et R05 : une
  correspondance est notée en tête du guide, et les phases 07 et 08 alignent leurs scénarios.
- Un fichier de log persistant (suite de la phase 05) rendrait les erreurs journalisées
  consultables après la fermeture de la fenêtre.
