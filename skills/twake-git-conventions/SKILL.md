---
name: twake-git-conventions
description: Use when writing commit messages, creating branches, or opening pull requests on Linagora/Twake/Cozy projects. Enforces Conventional Commits, one subject per commit (atomic commits), a structured PR workflow (branch, commit, push, gh pr create), lowercase PR titles under 70 chars, and PR bodies that open with a one-sentence TLDR above Context / Approach / Technical points, screenshots of the visible changes only, no invented motivation and no em dashes.
---

# Git Conventions (Twake / Linagora)

Apply these rules when committing code, writing commit messages, branching, or opening pull requests.

## Commit message format

Use **Conventional Commits**:

```
type(scope): Subject line in imperative mood

Body explaining WHY this change is needed, or HOW the
underlying issue was tracked down to this fix, when that
reasoning is non-obvious from the diff. Wrap body lines at
72 characters.

BREAKING CHANGE: describe the break and migration path.
```

### Allowed types

| Type | When to use |
|---|---|
| `feat` | A new feature visible to users, and every package upgrade in an app |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Formatting, whitespace, no logic change |
| `refactor` | Restructuring without behavior change |
| `test` | Adding or updating tests |
| `chore` | Build and tooling, with no impact for the user |

### Rules

- **Subject in imperative mood with sentence-case (first letter uppercase)**: "Add pagination", not "added" or "adds".
- **No body if the title and diff are self-explanatory.** A well-scoped, obvious change needs no description — an extra paragraph that just restates the diff is noise. Skip the body entirely in that case.
- **When a body is warranted, it explains WHY or HOW — never WHAT.** The code already shows what changed; a body that describes that is redundant. Only add a body to explain the reason the change is needed, or how you got from the symptom to this particular fix, when that reasoning is genuinely non-obvious from the diff.
- **Do not invent motivation.** If you do not know *why* the change is happening and there is no non-obvious *how* to explain, omit the body rather than manufacturing a rationale or restating the diff.
- **Wrap body at 72 chars per line**.
- **Pick the type from the change's impact for the user**, not from the files it touches.
- **A package upgrade in an app is always `feat`** (`feat: Upgrade cozy-ui from 148.0.0 to 148.0.1`), never `fix` or `chore(deps)`. Its effect for the user is unknown until you read everything the package changed between the two versions, so assume a feature change.
- **Breaking changes** must include a `BREAKING CHANGE:` footer with migration guidance. See below for what counts as one in a published package.

## Breaking changes in published packages

Packages released from their commits (lerna with `conventionalCommits`, as in cozy-libs, or release-please) compute their next version from the commit messages. A breaking change committed without the `BREAKING CHANGE:` footer is published as a minor or patch version, and breaks the apps that upgrade to it.

These changes are breaking for the consumers of a package, even when the diff is one line:

- Raising the minimum of a `peerDependencies` range.
- Adding a required peer dependency.
- Removing or renaming an export, a prop or an option.
- Changing a default value or a behavior that consumers rely on.
- Raising the minimum Node version in `engines`.

Rules:

- **Say it plainly when reporting**: "this is a breaking change, the package will be published as a major version". Do not leave it to be inferred from the diff.
- **Put the `BREAKING CHANGE:` footer on the commit that makes the change**, with what consumers must do.
- **A breaking change already published as a minor or patch cannot be reclassified.** Release a major version with a new commit in the package (a whitespace change is enough, in a file that no linter or formatter rewrites) whose footer is `BREAKING CHANGE:`, citing the PR that introduced the change.

## Atomic commits: one subject per commit

A commit must handle **exactly one subject**. Multiple concerns in a single commit make the change hard to review, hard to merge, and hard to revert.

- **Each dependency upgrade = its own commit.** Never bundle multiple dep bumps.
- **A library upgrade comes first in the PR**, before the commits that use it, and carries every change it forces (renamed exports, updated snapshots, adapted tests), so that it passes lint, tests and build on its own.
- **Do not mix** refactor + feature + fix in one commit.
- **Do not mix** unrelated files, even for small changes.
- Prefer many small commits over one large commit.

If the commit subject needs the word "and" to describe the change, split the commit.

## Revising commits after self-review or feedback

When a re-read (yours or a reviewer's) shows that an earlier commit in the branch needs to change, rewrite that commit in place. Do not stack a new commit on top whose only purpose is to patch an earlier one.

- **Never add a "fix previous commit" / fixup-style commit that exists only to correct an earlier commit in the same branch.** It forces whoever reads the history to accept commit N, then later find commit N+k quietly undoing or reshaping part of it — the branch is only correct after reading to the end, not at any commit in between.
- Rewrite with `git commit --fixup=<sha>` followed by `git rebase -i --autosquash`, or a plain `git rebase -i` to edit, reorder, or squash commits, so each commit in the final branch already reflects its intended final state.
- If several commits collapse into one coherent change once corrected, squash them.
- Rewriting local/unpushed commits needs no confirmation. Rewriting a branch already pushed (or already under review) requires `git push --force-with-lease` (never plain `--force`, never to `main`/`master`) — confirm with the user first, since it rewrites shared history.
- Exception: if a PR already has reviewer comments anchored to specific commits or lines and rewriting would erase that review trail, ask the user whether to rewrite anyway or add a clearly-scoped follow-up commit instead.

## Branches

- Feature branches: `feat/short-description`
- Fixes: `fix/short-description`
- Chores: `chore/short-description`
- Never force-push to `main` / `master`.
- `main` must always be production-ready. Use feature flags for unreleased work.

## Pull Requests

Pull requests must be as atomic as possible: one concern per PR, mirroring the atomic-commit rule at a larger granularity.

### Workflow

Every PR goes through the same mechanical steps:

1. Run `git diff` and `git status` to understand every change in scope.
2. Create a branch named `feat/...`, `fix/...`, or `chore/...` matching the nature of the change.
3. Stage the relevant files and commit with a clear message.
4. Publish the branch with `git push -u origin <branch>`.
5. Open the PR with `gh pr create --title "..." --body "..."`.

Whether a PR needs an approval is the repo's setting (branch protection), not this skill's. When you ask for a review, ask before merging and wait for it: a review asked for after the merge changes nothing.

### Title

- **Under 70 characters.**
- **Lowercase.**
- Short and direct. A Conventional Commits prefix is fine (`feat: ...`, `fix: ...`) when it fits.

### Body

The first line is a TLDR for a person who will read nothing else: `**TLDR:**` then one sentence, in plain words, that sums up the most important points of the three parts below (why the PR exists, how it answers that, the limit or open point worth knowing), with no heading above it and nothing before it.

Then three short parts, in this order, all succinct, plus `## Screenshots` when the PR changes what the user sees. Write like a human, never a per-commit walkthrough.

1. `## Context`: one or two sentences on why the PR exists (what the user wants, what happens today instead).
2. `## Approach`: how the PR answers that problem, just as briefly.
3. `## Technical points`: only what is not obvious from the diff, plus what is limiting or still open. Drop the section when there is nothing to say.

**Do not include:**
- Test plan sections.
- File lists or checkbox checklists.
- Em dashes, long dashes, or double dashes (`—`, `–`, `--`).
- Walls of text or implementation details.
- References to stakeholders, reviewers, or decisions not visible in the diff (no "as discussed", "per CTO review", "requested by team").
- Invented motivation.

### Screenshots

Screenshots show what the PR changes on screen (a component, a style, a layout, displayed text), so the reviewer sees it without running the branch. A screen that looks the same before and after adds nothing: compare the screens the PR touches first, then post only the ones that differ.

| The PR | Screenshots |
|---|---|
| A refactor, or a fix with no visible effect | None. The body says the render is unchanged. |
| A refactor or a fix that changes a screen anyway | "Before" and "After" of that screen, and a line in `## Technical points` saying the difference is intended, and why. |
| A fix with a visible effect | "Before" and "After" of each screen it changes. |
| A feature | What it adds: "After" only for a screen that did not exist. |

- Put them in a `## Screenshots` section, last in the body: one image per changed screen, "Before" on the left and "After" on the right, split by a grey vertical bar, each titled at the bottom, centred under its half. A new screen gets its "After" alone. GitHub opens an image at full size on click.
- Same screens, same window size and same data in both, so both halves have the same height. Add the desktop and mobile widths the PR touches.
- Seed the same documents for both runs, with fixed names: a timestamp or a random suffix in a name makes the two sides differ.
- Build each pair with ImageMagick (`magick` in version 7, `convert` in version 6). Before taking the screenshots, run `command -v magick || command -v convert`. When it prints nothing, stop and ask the user to install ImageMagick (`brew install imagemagick` on macOS, `sudo apt install imagemagick` on Debian or Ubuntu), then go on once it is installed:

  ```bash
  magick \( before.png -background white -gravity south -splice 0x88 -pointsize 48 -annotate +0+20 'Before' \) \
    \( -size 8x1 xc:'#9e9e9e' \) \
    \( after.png -background white -gravity south -splice 0x88 -pointsize 48 -annotate +0+20 'After' \) \
    -background '#9e9e9e' +append favorites-list.png
  ```
- Use fictional data only (for example Alice Martin, `alice@example.com`), never real people or customers. Look at each image before posting it.
- Attach them with `gh` (2.99.0 or later): `gh pr create --attach ./favorites-list.png`, or `gh pr edit <number> --attach ./favorites-list.png` on an existing PR. Write `![Favorites, list view](./favorites-list.png)` in the `## Screenshots` section and `gh` swaps the local path for the uploaded image; add alt text after `#`, as in `--attach './favorites-list.png#Favorites, list view'`. Without a reference in the body, the files are appended to it.
- Without `gh` 2.99.0, drag or paste the image into the PR description on GitHub. Do not commit the images to the repo.

### Scope (strict)

The PR body describes **only what the current diff changes**. Nothing else.

- Take the context from the issue the PR answers, the diff, or what the user said. Never from memory or prior conversations, and never invent it.
- Never quote or paraphrase text from other conversations, in any language.
- If the *why* is not evident from the code or commit, state the *what* plainly.
- When in doubt, keep the text literal to the diff.

## Examples

### Commit subjects

```
✅ feat(auth): Add passwordless magic-link login
✅ fix(calendar): Prevent duplicate events on timezone change
✅ feat: Upgrade cozy-ui from 148.0.0 to 148.0.1

❌ Updated stuff
❌ fix: bug
❌ feat: add login and fix navbar and update deps
❌ chore(deps): Upgrade cozy-ui from 148.0.0 to 148.0.1   (an app upgrade is feat)
```

### PR title

```
✅ feat: add passwordless magic-link login
✅ fix(calendar): prevent duplicate events on timezone change
✅ feat: upgrade cozy-ui to 148.0.1

❌ Feature: Add Passwordless Magic-Link Login to the Auth Flow   (too long, wrong case)
❌ WIP: stuff                                                    (vague)
```

### PR body (good example)

```
**TLDR:** Users who forgot their password can sign in with a one-time link sent by mail, valid 15 minutes and off by default.

## Context

Users who forgot their password can only reset it by mail, then sign in again.

## Approach

Sign in with a one-time link sent by mail, behind the `magicLink` flag (off by default).

## Technical points

- The link expires after 15 minutes; the expiry is not configurable yet.
```

### PR body (bad example)

```
## Summary

- Adds a new login feature as discussed with the CTO last week.
- Users have been asking for this for months, so this ships it.
- This rewrites the entire auth flow and also fixes several bugs.

## Test plan

- [ ] Login works
- [ ] Logout works
```

Problems with the bad example: no TLDR line, invented stakeholder motivation, a bullet list instead of Context / Approach, multiple concerns in one PR, a test plan section, a checklist.
