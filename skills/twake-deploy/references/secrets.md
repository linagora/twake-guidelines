# Secrets in the deploy repositories

The CI reads secrets from OpenBao (`openbao-get-secrets`, one KV path per environment, named in `.gitlab-ci.yml`) and exports each key as an environment variable. Templates read them with `requiredEnv`. Some repositories still hold SOPS `secrets.yaml` files: check which one the CI reads for your release before writing anywhere, and prefer OpenBao.

## The rule: write secrets, never read them

An agent may run `bao` to **create** a secret. It never reads a secret value: `bao kv get` only piped into `jq` that keeps key names, and no value from a Secret, a pod's environment or a CI log. A value an agent reads is a value in its transcript, and it has to be rotated.

What an agent may read is **names, lengths and hashes**:

```bash
# Keys of the path, and whether one exists
bao kv get -format=json <path> | jq '.data.data | keys'
bao kv get -format=json <path> | jq --arg k KEY '.data.data | has($k)'

# Keys of a Kubernetes Secret
kubectl -n <ns> get secret <name> -o json | jq '.data | keys'

# Two services share a value: compare hashes inside each pod
kubectl -n <ns> exec deploy/<d> -- sh -c 'printf %s "$VAR" | sha256sum' | cut -c1-12
```

Every command that touches a value keeps it inside the pipe and prints a name, a length or a hash at the end. Never print first and filter after: `cut`, `grep` or `sed` on a file whose shape you have not checked can print the value itself.

## Add a secret

1. Log in as the person: `bao login -method=oidc` (with the namespace the CI uses). The agent never handles a token itself.
2. Check the key does not exist yet (`has($k)` above). If it does, stop and ask: changing it is a rotation, which needs every service that reads it restarted.
3. Generate the value inside the write, so it is never printed:

   ```bash
   bao kv patch <path> KEY="$(openssl rand -hex 24)" >/dev/null && echo written
   ```

   Use `patch`, never `put`: `put` replaces the whole path and deletes every other key.
4. Check the key count went up by one, and the value's length: `bao kv get -format=json <path> | jq --arg k KEY '(.data.data | length), (.data.data[$k] | length)'`.
5. Reference it in the template: `{{ requiredEnv "KEY" }}` in `values.yaml.gotmpl`, or through the chart's Secret (`twake-helm-chart`), never as plain Deployment `env`.

Add the key **before** the merge request's pipeline runs. `requiredEnv` is evaluated for every release of `helmfile.yaml`, so a missing key fails the diff and apply of every release in the repository.

Each branch's OpenBao path is in its `.gitlab-ci.yml` (the `openbao-get-secrets` job). Production secrets are written by the maintainers, never by an agent. Name a key like the keys the release already reads (`<RELEASE>_<RELEASE>_ENV_<VAR>` in the helmfile repositories), and give two services that share a token the same key.

## Values the CI mangles

The CI passes OpenBao values through a GitLab dotenv report, which expands `$name` and rejects newlines. A value with `$` reaches the app truncated, and the apply shows no change. Generate values without `$` (hex), or store such a value base64-encoded and decode it: `requiredEnv "KEY" | b64dec | toJson`.

## Logs that print secrets

`helm diff` masks Secret data unless the environment runs it with `--show-secrets` (check `helmDefaults.diffArgs`; dev, staging and TWP production do), and it always prints plain Deployment `env` values. After a deploy that touched a secret on such an environment, erase the diff and apply logs (`glab api -X POST projects/:id/jobs/<id>/erase`, for the merge request's jobs and the target branch's) and delete any local copy.

## A changed secret does not restart pods

A pod reads its environment at start. After a secret changes, the pods keep the old value unless the chart rolls them (a `checksum/` annotation on the pod template that covers the Secret). Otherwise the deploy needs a restart (`kubectl -n <ns> rollout restart deploy/<deployment>`): ask someone allowed to change that cluster, and say so in the merge request.
