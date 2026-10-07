# NextGame - Git Conventions

## Branching Strategy

### Branch Types

| Type | Format | Example | Purpose |
|------|--------|---------|---------|
| Phase | `phase/XX-name` | `phase/00-bootstrap` | Implementing a development phase |
| Feature | `feature/short-description` | `feature/add-game-details` | Adding a new feature |
| Fix | `fix/short-description` | `fix/ranking-bug` | Bug fixes |
| Docs | `docs/short-description` | `docs/update-readme` | Documentation updates |
| Chore | `chore/short-description` | `chore/update-dependencies` | Maintenance tasks |

### Branch Naming Rules

- Use **kebab-case** for branch names
- Use **lowercase** letters only
- Keep names **short and descriptive**
- Include the **phase number** for phase branches
- Include the **scope** in parentheses for scoped branches

### Examples

```bash
# Phase branches (most common)
git checkout -b phase/00-bootstrap
git checkout -b phase/01-domain
git checkout -b phase/02-persistence

# Feature branches
git checkout -b feature/add-rawg-integration
git checkout -b feature/implement-dnd

# Fix branches
git checkout -b fix/ranking-algorithm-bug
git checkout -b fix/type-error-in-repository

# Documentation
git checkout -b docs/add-architecture-diagram
git checkout -b docs/update-phase-plans
```

---

## Commit Message Conventions

### Format

```
<type>(<scope>): <message>

[body]

[footer]
```

### Types

| Type | When to Use | Example |
|------|-------------|---------|
| `feat` | New feature | `feat(domain): add Game entity` |
| `fix` | Bug fix | `fix(ranking): correct tie-breaker order` |
| `docs` | Documentation | `docs: add architecture diagram` |
| `test` | Tests | `test(domain): add ranking service tests` |
| `chore` | Maintenance | `chore: update dependencies` |
| `refactor` | Code refactoring | `refactor(application): extract use case` |
| `build` | Build system | `build: configure Tauri + SvelteKit` |

### Scopes

| Scope | When to Use |
|-------|-------------|
| `domain` | Domain layer changes |
| `application` | Application layer changes |
| `infrastructure` | Infrastructure layer changes |
| `presentation` | UI/presentation layer changes |
| `shared` | Shared utilities |
| (none) | Project-wide or unspecified |

### Examples

```bash
# Good commit messages
git commit -m "feat(domain): add Game entity with value objects"
git commit -m "test(domain): add ranking service unit tests"
git commit -m "build: configure Tauri + SvelteKit project"
git commit -m "chore: set up project structure and tooling"
git commit -m "fix(ranking): prioritize owned games in tie-breaker"
git commit -m "docs: update phase-01 implementation plan"

# Bad commit messages (to avoid)
git commit -m "fixed stuff"                    # Too vague
git commit -m "WIP"                            # No description
git commit -m "updated files"                  # What files? How?
git commit -m "feat: added some code"          # Too generic
git commit -m "Fixes #123"                     # Missing type and description
```

### Body (Optional)

Use the body to explain **why** the change was made, not **what** was changed.

```bash
git commit -m "fix(ranking): prioritize owned games in tie-breaker

The previous implementation sorted alphabetically before checking owned status.
According to the ranking algorithm spec, owned games should come first when scores are equal.

This fixes the issue where unowned games with the same score appeared before owned games."
```

### Footer (Optional)

Use the footer for:
- Closing issues: `Closes #123` or `Fixes #456`
- Breaking changes: `BREAKING CHANGE: ...`
- Related PRs: `See also #789`

```bash
git commit -m "feat(api): add RAWG provider implementation

Implements GameMetadataProvider interface for RAWG API.

Fixes #42
Closes #45"
```

---

## Pull Request Conventions

### PR Title

Format: `[Phase XX] Description`

Examples:
- `[Phase 00] Configure Tauri + SvelteKit project`
- `[Phase 01] Add domain layer with Game entity`
- `[Feature] Add RAWG API integration`
- `[Fix] Correct ranking algorithm tie-breaker`

### PR Requirements

Before creating a PR:

- [ ] **All tests pass**: `npm run test`
- [ ] **TypeScript compiles**: `npm run typecheck`
- [ ] **Code is formatted**: Consistent with project style
- [ ] **Tests are added**: For new functionality
- [ ] **Documentation updated**: If applicable

### PR Size

- **Ideal**: < 500 lines changed
- **Maximum**: < 1000 lines (split if larger)
- **One phase per PR**: Unless phase is very small

### PR Description

Include:
- **What** was changed
- **Why** it was changed
- **How** it was tested
- **Screenshots** (for UI changes)

```markdown
## What
- Added Game entity with ManualRank and Metascore value objects
- Implemented ranking.service.ts with finalScore calculation
- Added unit tests for ranking logic

## Why
Phase 01 requires domain layer implementation. The ranking algorithm is the heart of the project.

## Testing
- All existing tests pass
- New tests in tests/domain/ranking.spec.ts cover all edge cases
- TypeScript compilation succeeds

## Checklist
- [x] All tests pass
- [x] TypeScript compiles
- [x] Follows project conventions
```

---

## Git Workflow

### Starting Work

```bash
# Update local main branch
git checkout main
git pull origin main

# Create new feature branch
git checkout -b phase/01-domain
```

### During Work

```bash
# Make changes
git add .

# Commit with good message
git commit -m "feat(domain): add Game entity"

# Continue working
git add .
git commit -m "test(domain): add Game entity tests"
```

### Finishing Work

```bash
# Run final checks
npm run test
npm run typecheck

# Push to remote
git push origin phase/01-domain

# Create PR on GitHub/GitLab
```

### After PR is Merged

```bash
# Delete local branch
git checkout main
git branch -d phase/01-domain

# Pull latest changes
git pull origin main
```

---

## Resolving Merge Conflicts

### When You Have Conflicts

```bash
# Rebase on main
git checkout phase/01-domain
git rebase main

# Or merge main into your branch
git merge main
```

### Resolving Conflicts

1. **Identify conflicts**: Look for `<<<<<<<`, `=======`, `>>>>>>>` markers
2. **Edit files**: Manually resolve conflicts in your IDE
3. **Mark as resolved**:
   ```bash
   git add <resolved-file>
   ```
4. **Continue**:
   ```bash
   git rebase --continue  # if rebasing
   git commit             # if merging
   ```

### Best Practices

- **Pull frequently**: `git pull --rebase origin main` to avoid big conflicts
- **Small commits**: Easier to resolve conflicts in small changes
- **Communicate**: If working with others, coordinate on who merges when
- **Test after merge**: Always run tests after resolving conflicts

---

## Git Configuration

### Recommended Git Config

```bash
# Global config
.gitconfig
[user]
    name = Your Name
    email = your.email@example.com
[core]
    editor = code --wait  # or your preferred editor
[pull]
    rebase = true
[merge]
    tool = vimdiff  # or your preferred merge tool
```

### Project-Specific Config

```bash
# .git/config for this repo
[core]
    autocrlf = input  # On Windows
    # or
    autocrlf = false # On Linux/Mac
```

---

## Git Hooks (Optional)

### Pre-commit Hook

Create `.git/hooks/pre-commit`:

```bash
#!/bin/sh

# Run tests
npm run test

# Run typecheck
npm run typecheck

# If any fail, exit with error
exit $?
```

Make it executable:
```bash
chmod +x .git/hooks/pre-commit
```

### Pre-push Hook

```bash
#!/bin/sh

# Run full test suite
npm run test

# Run build
npm run build

exit $?
```

---

## Summary

| Aspect | Convention |
|--------|------------|
| Branch naming | kebab-case, descriptive |
| Commit message | type(scope): message |
| PR title | [Phase XX] Description |
| PR size | < 500 lines preferred |
| Tests | Must pass before commit |
| Type check | Must pass before commit |

**REMEMBER**: Good Git hygiene makes collaboration easier and history cleaner.

---

*See [development.md](./development.md) for the development workflow*
*See [coding-standards.md](./coding-standards.md) for code style*
