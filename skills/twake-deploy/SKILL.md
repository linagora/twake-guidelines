---
name: twake-deploy
description: "Use when deploying a version of a Twake service to dev, staging or production (TWP or LINAGORA), changing its deployed configuration, or adding a secret it reads"
---

# Deploy (Twake / Linagora)

Every Twake environment is a helmfile repository on the internal GitLab. A merge request runs a diff; after the merge, a person or an agent plays a **manual apply job**, and only that job changes the cluster. Nothing deploys on merge, on any environment.

| Environment | Deploy repository | Branch | Who merges and applies |
|---|---|---|---|
| dev | `twake-workplace-cozy-apps` | `main` | you |
| staging | `twake-workplace-apps` | `main` | you |
| TWP production | `twake-workplace-apps` | `prd` | the deploy repository's maintainers |
| LINAGORA production | `twp-lng-apps` | `main` | the deploy repository's maintainers |

A version moves **dev, then staging, then production**, and is verified at each stop before the next. Staging takes a version that works on dev; production takes a version that works on staging. For production the agent opens the merge request and stops: merging and applying there belong to the maintainers.

Each release keeps its values in `configs/<namespace>/<release>/values.yaml` (secrets referenced from `values.yaml.gotmpl`) and its chart and chart version in `helmfile.yaml`. The CI job names, and how each environment builds its pipeline, are in [references/environments.md](references/environments.md). Secrets, and the `bao` rules, are in [references/secrets.md](references/secrets.md): read it before any change that adds or reads a secret.

Cozy apps (Drive, Mail, the admin app...) do not go through these repositories: their stable tag publishes to the registry's stable channel, which is production (`twake-create-app`). A feature behind a cozy flag is live only once the flag is set (`twake-bender-scripts`).

## 1. Map the environment and the release

Find the environment's row in the table. An environment the table does not name, or a cluster you cannot map to one row, is a question for the person who asked, before any merge or apply. Then find the release in that repository:

```bash
git fetch origin
git grep -n 'repository:.*<image>' origin/<branch> -- configs
git show origin/<branch>:helmfile.yaml | grep -n -A4 'name: <release>'
```

The **release name** (the `name:` in `helmfile.yaml`) is what the CI jobs carry, and it often differs from the image name. A pointer from someone else to "the" repository is a guess until this grep confirms it.

Done when you can name the repository, the branch, the release name and its values files.

## 2. Check the version and the previous stop

- The image or chart exists: its release run (`twake-release`, `twake-helm-chart`) is green.
- The previous stop runs it and it works there: for staging, dev; for production, staging.
- The target does not already run it: read the tag on `origin/<branch>`.
- No merge request already does it: `glab mr list --search <version> --all`.

Done when you can name the run that published the version, the version the target runs today, and the previous stop that runs it.

## 3. Collect what the version needs

Read what changed between the running version and the new one: every commit body of every skipped version (`git log <old-tag>..<new-tag> -- <project>`), not only titles. List:

- **The rest of the feature**: a backend change is often half a feature. The frontend or cozy app that uses it, and the flag that shows it, have their own path to this environment. Say in the merge request what is still missing there, so nobody reads the deploy as "the feature is live".
- **Behaviour that changes on deploy**, even without a migration: a rotated session, a re-render of every tenant, a new default.
- **New configuration** the service reads (env vars, config keys), and whether the chart renders them: if not, see `twake-helm-chart`.
- **New secrets**: they go into OpenBao **before** the merge ([references/secrets.md](references/secrets.md)). On production the maintainers create them: name the key and the path in the hand-off.
- **Other services** it needs at a newer version, and the order between them (`twake-backward-compatibility`). The dependency deploys first; two releases that must ship together go in one merge request.
- **Data steps**: schema migrations, upgrade instructions of a stateful backend. They run before the apply that needs them.
- **The format of any credential list** you add to (`id:secret:name`...): read the consumer's parser, never guess.

On the previous stop, this list is already in the deploy repository's history: `git log -p --grep <app> origin/<branch>` there shows what it needed. Port that change, but check it against this environment first: the chart version and values often differ between stops (`git diff origin/main origin/prd -- helmfile.yaml configs/<namespace>/<release>`). A patch written for another chart version must still find its target: render this environment's chart (`helm template`) and look.

Done when every item has a place in the merge request or a step before the merge.

## 4. Branch, edit, open the merge request

```bash
git switch -c chore/<app>/<version> origin/<branch>
```

Change the image `tag:` line or the chart `version:`, plus only the configuration from step 3. A new release pins its image repository and tag and writes out the configuration it runs with, like the repository's other releases.

Commit and merge request title: `chore(<app>): deploy <version> to <environment>`. The body is one line with the version change, plus where the version comes from when it is not a plain step forward (a rollback, a maintenance line).

```bash
glab mr create --source-branch chore/<app>/<version> --target-branch <branch> --title "..." --description "..."
```

For production, stop here and give the merge request link, with the step 3 list for the maintainers (secrets to create, order, data steps). For TWP production, branch from `prd` and target `prd`, after checking `glab mr list --target-branch prd` for an open one on the same app. Update it when it is the same promotion; one that deploys an older version than `prd` runs is stale: name it in the hand-off for its author or the maintainers to close.

## 5. Read the diff

Check each diff job's log shows what you meant to change, and nothing else. On an environment that diffs with `--show-secrets`, never read the raw log: save it to a file and read secret lines by key name only (`glab ci trace <id> > diff.log`, then `sed 's/\x1b\[[0-9;]*m//g' diff.log | grep -oE '^[+-] +[A-Za-z0-9_.-]+:'`), and erase the job's log once the deploy is done ([references/secrets.md](references/secrets.md)).

- **The job, not the pipeline**: on staging, diff jobs may fail while the pipeline stays green. Read each diff job's own status and its last lines.
- **A failed diff** that says `required env var ... is not set` means a secret is missing in OpenBao; it fails the diff of **every** release, not only yours.
- **Changes you did not make** (another key, another release) are drift: someone changed the cluster or `main` without an apply. Find out what before applying it. A release with `jsonPatches` shows its whole patched ConfigMap or Secret as removed and added: compare both sides key by key (`twake-helm-chart`).
Done when every changed line of every diff job is explained.

## 6. Merge and apply (dev and staging)

Merge as soon as step 5 is done. Then confirm the merge request's `state` is `merged` (`glab api projects/:id/merge_requests/<iid>`): when an approval rule applies, `glab mr merge` prints success while it only arms auto-merge.

The merge starts a pipeline on the target branch, with two levels:

- The **parent** runs `detect-helmfile-changes`, then the `trigger-child-pipeline` bridge. The bridge waits for the child to finish, and the child holds manual jobs: it stays pending until those are played, so the parent never finishes by itself. Never wait on it.
- The **child** holds, per changed release, a diff job and a manual apply job (`apply-<release>` on dev, `stg-apply-<release>` on staging). Its id is the bridge's `downstream_pipeline.id`:

```bash
P=$(glab api "projects/:id/pipelines?sha=<merge-commit>&ref=<branch>" | jq -r '.[0].id')
C=$(glab api "projects/:id/pipelines/$P/bridges" | jq -r '.[0].downstream_pipeline.id')
glab api "projects/:id/pipelines/$C/jobs" | jq -r '.[] | "\(.id) \(.name) \(.status)"'
```

An apply job is `created` while its diff runs, then `manual`. Play it then (`glab api -X POST projects/:id/jobs/<id>/play`), and follow that job alone: `glab ci trace <id>` returns when it ends. With several releases, play them in the step 3 order, verifying each (step 7) before the next that depends on it; play independent ones together. Every changed release has its own apply job: list them all, so none is left unplayed.

Done when every changed release's apply job is green.

## 7. Verify

Verify with what you have access to, and say which checks you ran.

**The feature**, always: use it the way a user or a calling service would. Call the endpoint, open the screen, check the service accepts the new credential (a call with it succeeds, a call without it is refused).

**The cluster**, with a kubeconfig for that environment (most developers have none, and it is read-only: `get`, `describe`, `logs`, `exec` for a read):

```bash
kubectl config current-context   # the environment's cluster, nothing else
kubectl -n <namespace> rollout status deploy/<deployment>
kubectl -n <namespace> get deploy <deployment> -o jsonpath='{.spec.template.spec.containers[*].image}'
kubectl -n <namespace> get pods
kubectl -n <namespace> get rs
kubectl -n <namespace> logs deploy/<deployment> --tail=50
```

- Every pod of the namespace, not only the one you changed: a chart bump can crash a sibling while the old pod keeps serving.
- An old ReplicaSet still holding pods means the rollout stopped halfway: the Service sends traffic to both versions.
- A StatefulSet does not replace a pod that never became Ready.

Without a kubeconfig, read the apply job's log (`STATUS: deployed`, no rollout timeout), check the feature, and say the pods were not checked. A crash, a stuck rollout or a pod to delete is for someone with cluster access: report it, with the apply job link.

Done when the feature works, and (with access) every pod of the namespace runs and no old ReplicaSet holds pods. A green apply job alone proves only that helm returned.

## 8. Roll back

A deploy that breaks goes back the same way it came: a revert merge request (`git revert -m 1 <merge-commit>`), merged and applied like any other. On production, open it and hand it to the maintainers. A secret added in OpenBao stays; a data migration may not undo, so step 3 says so before the merge.

## Gotchas

- **Only the CI changes the cluster**: a `helm upgrade` or `kubectl` edit from a workstation renders without what the pipeline adds (secrets, post-renderers), crashes pods, and the next apply reverts it anyway.
- **A reused tag may not pull**: with `pullPolicy: IfNotPresent`, a node that already has the tag keeps the old image. Deploy a new tag, never rebuild an existing one.
- **An image name is not its source**: a monorepo image (`<project>` built from the `<project>-v1.2.3` tag) pins its libraries in `package.json`. Read that pin before debugging a library's code against what runs.
- **A dev workaround is not a production change**: before porting a patch, a vendored file or a `jsonPatches` entry to the next stop, check whether the new version already covers it, and port the version instead.
