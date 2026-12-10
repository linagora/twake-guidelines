---
name: twake-release
description: "Use when releasing a Twake service, app or library: bumping its version and pushing the tag that makes CI publish the image or package"
---

# Release (Twake / Linagora)

A release is a version in the project's manifest plus a git tag. The tag, not the merge, is what makes CI build and publish the image or package. Deploying that version somewhere is the next step, see `twake-deploy`.

The version lives where CI reads it: `package.json` for services and libraries, `manifest.webapp` and `package.json` for a cozy app. For a cozy app, the tag is the deploy: a plain `X.Y.Z` tag publishes to the stable channel, which is production; a `X.Y.Z-beta.N` tag does not. A Helm chart is released by merging its version bump, not by a tag you push (`twake-helm-chart`).

## 1. Sync and list what ships

```bash
git switch main && git pull
git log --oneline <last-tag>..HEAD -- <project-folder>
```

`main` stands for the repository's default branch: many cozy apps use `master` (`git remote show origin | grep 'HEAD branch'`).

A pull request that changed several projects needs one release per project: list every folder it touched.

Done when `main` is up to date with `origin/main` and you can name every change the release ships. A change in that list that is not ready for the environments it will reach is a question for its author before tagging.

## 2. Read the tag format from CI

Each project's release workflow declares the tags it reacts to. Read it, never guess it:

```bash
grep -rn -A3 "tags:" .github/workflows/
```

In a monorepo every project has its own prefix: `<project>-v[0-9]+.[0-9]+.[0-9]+*` means the tag is `<project>-v1.2.3`. A cozy app's tag is the bare `X.Y.Z`. A tag with the wrong prefix pushes fine and publishes nothing.

Done when you can write the exact tag the workflow will match. The steps below call it `<tag>`.

## 3. Bump, or only tag

Someone may have bumped `package.json` by hand without tagging. Check before bumping, or you skip a version:

```bash
CURRENT=$(node -p "require('./package.json').version")   # in the project's folder
git ls-remote --tags origin "<tag for $CURRENT>"
```

For a cozy app, also read `version` in `manifest.webapp`: when it differs from `package.json`, stop and ask which one is right.

- **The tag exists**: that version is released. Bump (step 4).
- **The tag is missing**: the bump is done. Confirm it is committed on `main`, then only tag (step 5).

## 4. Bump and push

Patch by default; minor or major only when asked, or when the change is a `BREAKING CHANGE:` of a published package (`twake-git-conventions`).

```bash
npm version patch --no-git-tag-version
git add package.json <the project's lockfile, if it has one>
git commit -m "chore(<project>): bump version to <new>"
git push origin main
```

`--no-git-tag-version` keeps npm from creating an unprefixed `v1.2.3` tag. For a cozy app, set the same version in `manifest.webapp` and stage it too: the registry publishes the manifest's version. Stage only the manifests and the lockfile (`package-lock.json`, `pnpm-lock.yaml` or `yarn.lock`, whichever the project has): the working tree may hold other changes.

The version commit is the one commit that goes straight to `main`. If the branch protection refuses it, or the repository has its own bump workflow (a cozy app's `create-bump-pr.yml`), stop and ask; do not open a pull request for it on your own.

## 5. Tag and push the tag

```bash
git tag <tag>
git push origin <tag>
```

## 6. Watch the publish run

```bash
gh run list --branch <tag> --limit 1
gh run watch <run-id> --exit-status
```

Done when the run is green: the image or package exists and `twake-deploy` can use it. A red run means nothing was published; fix it and release a new patch, never move a pushed tag.

## Other release lines

A service whose production runs a maintenance line (a `*-release/*` branch) ships production fixes from that branch, not from `main`: a tag cut from `main` would ship unreleased features. Check the project's README for such a line before tagging a fix meant for production.
