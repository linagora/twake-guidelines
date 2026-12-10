# Environments: how each deploy repository's CI works

Read the repository's `.gitlab-ci.yml` and README when this page and the repository disagree: the repository wins.

## dev: `twake-workplace-cozy-apps`, branch `main`

- Merge request and `main`: the parent runs `openbao-get-secrets`, `detect-helmfile-changes`, then `trigger-child-pipeline` (the child runs its own `openbao-get-secrets` too, on every environment). The child holds `diff-<release>` and manual `apply-<release>`.
- A change that git does not show (a new OpenBao value): run a pipeline on `main` with `FORCE_RELEASES=<release>[,<release>]`. It builds the same child pipeline; its apply jobs are still manual.
- An approval rule can block the merge (`security_policy_violations`): leave the merge request open for an approver, then merge again, since auto-merge may not fire after the approval.

## staging: `twake-workplace-apps`, branch `main`

- Same two levels as dev. The child holds `openbao-get-secrets`, `stg-diff-<release>` and manual `stg-apply-<release>`.
- `stg-diff-*` jobs are allowed to fail: a failed diff leaves the pipeline green. Read each diff job.
- `detect-helmfile-changes` picks releases from changed `configs/<namespace>/<release>/` folders, and from `helmfile.yaml` when a release's `chart:` or `version:` changes. A change to `helmDefaults`, `templates` or `bases` (or a branch with no base) triggers every release: apply only the ones you changed. A release's inline `values:`, `set:` or `jsonPatches` alone triggers nothing: check the child pipeline lists the release, and pair such a change with its config folder, or ask the maintainers to force it.
- `trigger-redeploy` lets an allow-listed external pipeline redeploy a release; it is not for manual deploys.

## TWP production: `twake-workplace-apps`, branch `prd`

- Promotion is a merge request into `prd`. Its child pipeline holds `prd-diff-<release>` and manual `prd-apply-<release>`, merged and played by the maintainers.
- A pipeline run by hand on `prd` with `RELEASES=<release>[,<release>]` rebuilds the child for those releases (the `prd` counterpart of dev's `FORCE_RELEASES`), for a change git does not show.
- `prd` and `main` drift: chart versions and values often differ. Compare them before porting a staging change (`twake-deploy` step 3).
- The same detection rules as staging apply.

## LINAGORA production: `twp-lng-apps`, branch `main`

- No child pipeline: `openbao-get-secrets`, `diff: [<release>]` and manual `apply: [<release>]` sit on the pipeline itself, as a matrix of release names.
- They run only when `configs/**/<release>/` or `charts/<release>/` change. A chart `version:` bump in `helmfile.yaml` alone gets no job; a new release also needs its name added to the matrix in `.gitlab-ci.yml`.
