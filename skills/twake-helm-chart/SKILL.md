---
name: twake-helm-chart
description: "Use when a Twake service needs a Helm chart change: a new value, template or env var the chart cannot render yet, or a chart version bump in a deploy repository"
---

# Helm charts (Twake / Linagora)

Each chart lives in its own repository on the internal GitLab, and its CI publishes it to the LINAGORA chart repository (`linagora` in `helm repo list`). A deploy repository then pins it by `version:` in `helmfile.yaml` (`twake-deploy`).

## 1. Decide: chart change or patch

A service version that reads a new setting needs the chart to render it. Two ways:

- **Change the chart** (the default): every deployment gets the key, with its default in `values.yaml`.
- **Patch the rendered object** from the deploy repository, while the chart change is not released: a `jsonPatches` entry on the release in `helmfile.yaml`. It is a stopgap, copied into every environment that needs it; open the chart change at the same time.

## 2. Change the chart

1. Add the value to `values.yaml` with a working default, and render it in the template. A default that leaves the feature off keeps every deployment working before it sets the value (`twake-backward-compatibility`).
2. Put credentials in a Secret the container reads with `envFrom: secretRef`, never as inline `env:` values in the Deployment, nor built into a URL or config string. `helm diff` prints a Deployment's env in clear into every CI log; Secret data stays masked wherever the environment does not diff with `--show-secrets`.
   A chart that already renders credentials inline (a plain `env:` list) gets this change first. Until it ships, a secret added through it is printed by every diff: erase those logs after each deploy (`twake-deploy`, references/secrets.md).
3. Add a `checksum/<name>` annotation on the pod template for each ConfigMap and Secret it reads, so a changed value rolls the pods.
4. **Bump `version` in `Chart.yaml`**, and `appVersion` when the chart follows a new app version. On `main`, CI tags the chart version and **force-moves an existing tag**: a change merged without a bump never reaches the deploy repositories as a new version, and the package already published under that version is refused or overwritten.
5. Check it renders: `helm lint -f values.yaml` and `helm template . -f values.yaml`, the same checks as CI.

Open the merge request; once merged, CI tags the version and publishes it. Before waiting on anything, read the merge request's state and the published versions: someone may have merged it already. Publishing is the chart repository's CI's job: a chart pushed by hand to a registry is a chart no deploy repository finds. Done when `helm repo update && helm search repo linagora/<chart> --versions` lists the new version.

A new chart copies a sibling chart's conventions before inventing its own: a database is one `database.url` value (one `DATABASE_URL`), not host, port, user and password fields.

## 3. Bump the chart in a deploy repository

Before changing `version:` in `helmfile.yaml`, compare what the bump brings, since it may span several releases:

```bash
D=$(mktemp -d)
helm pull linagora/<chart> --version <current> --untar -d "$D/old"
helm pull linagora/<chart> --version <new> --untar -d "$D/new"
diff -r "$D/old/<chart>" "$D/new/<chart>"
```

Look for moved mounts, renamed keys and new required values: a chart that moves a config file's mount path crashes every pod that still reads the old one.

Done when every new value has a default that fits this environment, or the deploy repository sets it. Then deploy as in `twake-deploy`, and check every pod of the release after the apply, not only the one you expected to change.

## Patching with jsonPatches

A patch targets one rendered object by kind and name:

```yaml
  - name: my-backend
    chart: linagora/my-backend
    version: 0.6.0
    # The chart has no key for FEATURE_URL yet: it goes straight into its ConfigMap
    jsonPatches:
      - target:
          version: v1
          kind: ConfigMap
          name: my-backend
        patch:
          - op: add
            path: /data/FEATURE_URL
            value: http://feature.feature.svc:3000
```

- Say why in a comment above the patch, and remove it when the chart ships the key.
- The target `name` is the rendered object's name (often `<release>-<chart>`), not the release name: read it from `helm template` or the previous diff.
- A secret goes into the chart's Secret, base64-encoded: `value: {{ requiredEnv "FEATURE_TOKEN" | b64enc | toJson }}`. Never inline it in the Deployment.
- `helmfile.yaml` is rendered for every release: a `requiredEnv` there fails the diff and apply of **every** release until the key exists in OpenBao. Add the key before the merge request (`twake-deploy`, references/secrets.md).
- A patch alone does not trigger the release's CI jobs on every environment: pair it with a change in the release's config folder (the version bump that needs it), and check the child pipeline lists the release.
- The first diff with a patch shows the whole ConfigMap or Secret as removed and added: the patch re-serialises the object. Compare the keys and values on both sides by script, and expect only your patched keys to differ.
- The chart's `checksum/` annotations hash its own template, not the patched output, so a patch does not roll the pods. They roll when the same apply changes the image; otherwise someone with cluster access runs `kubectl rollout restart deploy/<deployment>`.
- Guard a patch that depends on the chart's layout with `op: test` on the value it expects, so a chart bump that moves it fails the apply instead of patching the wrong thing.
