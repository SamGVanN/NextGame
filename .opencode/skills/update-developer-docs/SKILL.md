---
name: Update Developer Docs
description: Use when project prerequisites, toolchain versions, or build/launch commands change (Node/npm/Rust, package.json engines or scripts, Cargo.toml, tauri.conf.json) and docs/DEVELOPMENT/development.md must stay accurate.
---

# Update Developer Docs

Keep `docs/DEVELOPMENT/development.md` synchronized with the project's actual
toolchain and commands. That guide is the source of truth a new contributor
follows to install, launch, and build NextGame.

## When to use

- `package.json` `engines`, scripts, or major dependency versions change.
- `src-tauri/Cargo.toml` (`rust-version`, Tauri version) changes.
- `src-tauri/tauri.conf.json` (`build.devUrl`, `build.frontendDist`, hooks,
  bundle configuration) changes.
- A command is added, renamed, or removed.
- CI starts requiring a different Node or Rust version.
- A contributor reports that the documented setup no longer works.

> If the prerequisite change comes from a dependency version bump, run the
> `dependency-compatibility` skill first to establish whether the bump is safe.
> Then use this skill to synchronize the guide. This skill documents the
> outcome; it does not re-do compatibility analysis.

## Sources of truth

| Fact | Read from |
|------|-----------|
| Node/npm minimums | `package.json` → `engines` |
| Available commands | `package.json` → `scripts` |
| Rust minimum | `src-tauri/Cargo.toml` → `package.rust-version` |
| Dev server URL, frontend assets, hooks | `src-tauri/tauri.conf.json` → `build` |
| Frontend output directory | `svelte.config.js` (adapter-static) and `build.frontendDist` |
| Required Tauri scaffold files | `src-tauri/build.rs`, `src-tauri/icons/`, `src-tauri/capabilities/` |

Never guess these values. Read them before editing the guide.

## Workflow

1. **Run the drift check** from the repository root:

   ```bash
   node .opencode/skills/update-developer-docs/scripts/check-docs-drift.mjs
   ```

   Treat every `[FAIL]` as something to fix. Review `[warn]` lines and decide
   whether they are real drift.

2. **Compare the changed fact with the guide.** Read the relevant section of
   `docs/DEVELOPMENT/development.md`: prerequisites, launch, build, outputs, or
   troubleshooting.

3. **Update only what changed**, keeping the existing structure and tone.
   Typical edits:

   - Prerequisites table: Node/npm/Rust minimums.
   - OS dependency commands: Fedora, Debian/Ubuntu, macOS, Windows.
   - Toolchain verification and install commands.
   - `npm run ...` commands.
   - Build commands, outputs, and troubleshooting entries.

4. **Update related references** when the same fact is repeated elsewhere.
   Search before finishing:

   ```bash
   grep -rnE "Node 20|npm 10|npm run build|tauri build|frontendDist|localhost:5173" README.md AGENTS.md docs .ia
   ```

   Do not rewrite unrelated documentation; update only statements that are now
   wrong.

5. **Validate what can be validated**:

   ```bash
   npm run typecheck
   npm run test
   npm run build
   ```

   If Rust and the Tauri system dependencies are installed, also run:

   ```bash
   npm run tauri build -- --no-bundle
   ```

   Report exactly which checks ran and which were skipped because the
   toolchain is not installed.

6. **Re-run the drift check** and report the final result.

## Rules

- **Scripts first.** Never document an `npm run` command that is absent from
  `package.json` scripts.
- **One version, one place.** If `engines.node` changes, update the
  prerequisites table and any troubleshooting text that mentions Node. Keep
  `package.json` as the source of truth.
- **Frontend build ≠ desktop build.** `npm run build` produces `build/`;
  `npm run tauri build` compiles the desktop app and runs `beforeBuildCommand`.
  Do not merge the two explanations.
- **Watch for hook recursion.** If `beforeBuildCommand` is `npm run build`, the
  `build` script must not call `npm run tauri build` (or `tauri build`). The
  drift checker flags this.
- **`frontendDist` must match the adapter output.** For the static SvelteKit
  adapter it is `../build`.
- **Tauri needs its scaffold.** The Rust build requires `src-tauri/build.rs` and
  an RGBA `src-tauri/icons/icon.png` (on Unix). If icons are missing, generate
  them with `npx tauri icon <1024×1024-source.png>`.
- **Do not claim success you did not verify.** If Rust/system dependencies are
  missing, say the desktop build was not run.
- **Keep OS commands accurate.** Verify Fedora/Debian/macOS/Windows instructions
  against the Tauri prerequisites page when changing them. Use
  `npx tauri info` to confirm what is actually missing.
- **Preserve unrelated content.** Use targeted edits; do not reorder or rewrite
  the guide for style.

## Guide checklist

Before finishing, confirm the guide still covers:

- [ ] Prerequisites table and OS-specific dependencies
- [ ] Rust installation and `npx tauri info`
- [ ] First-time `npm install`
- [ ] Development launch (`npm run tauri dev`, `npm run dev`)
- [ ] Quality checks (`typecheck`, `test`, `check`, watch/UI)
- [ ] Frontend build, desktop build, `--debug`, `--no-bundle`
- [ ] Build output locations
- [ ] Troubleshooting for missing WebKit/GTK, Rust, `frontendDist`, icons, and
      packaging tools

## Output

Report:

1. What prerequisite or command changed.
2. The exact sections of `docs/DEVELOPMENT/development.md` that were updated.
3. The drift-check result.
4. Which verification commands passed or were skipped.
