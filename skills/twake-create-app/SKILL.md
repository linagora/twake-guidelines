---
name: twake-create-app
description: Use when creating or bootstrapping a new Twake/Cozy web app to publish on the Cozy registry — whether the app uses the cozy-stack as its backend or wraps a service that has its own backend (a "coquille"). Triggers on scaffolding a new cozy app, deciding between a cozy-client app and an external-service wrapper, wiring Sentry on sentry.linagora.com, and setting up registry publish CI (cozy-app-publish, REGISTRY_TOKEN, channels).
---

# Create a new Twake / Cozy web app

Apply when starting a **new** Twake/Cozy web app that will be published on the Cozy
registry. This covers the choice of app shape, the scaffold, the mandatory Sentry
wiring, and the publish CI. It stops at "ready to publish"; use `twake-cozy-dev-env`
to run and test it locally, and the convention skills to write its code.

The repo can live anywhere on GitHub — typically the developer's own user first,
not an org. No org or editor is imposed.

## 1. The one decision that shapes everything: where is the backend?

```dot
digraph backend {
  q [shape=diamond label="Does the app bring its own backend?"];
  pure [shape=box label="No — uses cozy-stack as backend\n→ pure cozy app (cozy-client + doctypes)"];
  shell [shape=box label="Yes — has its own backend\n→ coquille wrapping the external service"];
  q -> pure [label="no"];
  q -> shell [label="yes"];
}
```

Both shapes converge on the same Sentry + publication setup (sections 4–5).

## 2. Pure cozy app (backend = cozy-stack)

- Scaffold from **`cozy/cozy-app-template`** (rsbuild, `manifest.webapp`, eslint flat
  config, jest). Prefer it to the older `cozy/create-cozy-app` CLI.
- Fill `manifest.webapp`: `slug`, `name`, `version`, `type: "webapp"`, `editor`,
  `icon`, `licence`, `categories`, `routes`, and **`permissions`** scoped to the real
  doctypes the app reads/writes.
- Write the code per the convention skills: `twake-cozy-client` (queries/doctypes),
  `twake-react-conventions`, `twake-javascript-conventions` / `twake-typescript-conventions`.

## 3. Coquille (backend = the app's own service)

Reference apps: **`cozy/cozy-twakechat`**, **`cozy/cozy-twakemail`**,
**`cozy/cozy-twakecalendar`**. These are **not** raw iframes — they are thin, real
cozy-client apps (`AppProviders` + `client` + `AppRouter`) with the same rsbuild
scaffold as the template.

The coquille points to its external service through a **cozy flag** named in the
manifest:

- `manifest.webapp` → **`client_url_flag`** = the flag holding the service URL.
  **Nomenclature: `<slug>.embedded-app-url`** (e.g. `chat.embedded-app-url`). Respect it.
- Also set `name_prefix` (e.g. `"Twake"`), `developer` (`{ name, url }`), and — if a
  companion mobile app exists — the `mobile` block (`schema` deep-link,
  `id_playstore`, `id_appstore`).
- The Twake wrappers use `editor: "Cozy"` + `name_prefix: "Twake"`, not `editor: "Twake"`.

## 4. Sentry (mandatory) — sentry.linagora.com

Every published app reports to `sentry.linagora.com`, organization `linagora`, one
project per app (e.g. `twake-mail`, `twake-chat`):

- Create a **new project** there → get **its own DSN** (do not reuse another app's DSN).
  Turn on "Prevent storing of IP addresses" and the server-side data scrubbing.
- Add `@linagora/twake-feedback` and `@sentry/react`. Create the integration with
  `makeFeedbackIntegration()` and call `Sentry.init({ dsn, release: appMetadata.version,
  environment, integrations: [feedback] })`. `release` is the app version, `environment`
  the deployment (`production`, `staging`...). The DSN is public by design and may be
  hard-coded or injected at runtime, as the app prefers.
- Source maps: add `pluginSentrySourceMaps({ release })` from
  `@linagora/twake-feedback/rsbuild` (v2.1.0+, with `@sentry/bundler-plugins` as a dev
  dependency). `release` must be the one given to `Sentry.init`. The plugin uploads the
  maps as "hidden" ones, then deletes them from the output. Without the four variables
  below the build still passes, with a warning, and no map is made.
- In CI, give the build the repository **variables** `SENTRY_URL`, `SENTRY_ORG`,
  `SENTRY_PROJECT` and the **secret** `SENTRY_AUTH_TOKEN`: an organization token with scope
  `org:ci`, kept in the GitHub secrets only, never in the repo or on a disk.
- **A release is a tag**, built by CI from that tag, which uploads its maps. Never build
  or publish a release by hand: a build made elsewhere has no source maps in Sentry.
- Personal data: no default PII (`dataCollection.userInfo: false` in `@sentry/react` v11), no cookies, headers, request
  bodies or query strings. Scrub URLs, breadcrumbs and messages in `beforeSend` /
  `beforeBreadcrumb`: no address, name, subject or file name; the user is a pseudonym,
  never an email. A feedback does not go through `beforeSend`: scrub it separately, and
  keep the message the user typed.

> The current Twake coquilles (`cozy-twakechat` …) ship **without** Sentry. That is a
> gap to close on a new app, **not** a pattern to copy.

## 5. Publication on the Cozy registry + CI

Copy the pattern from a reference app (twakechat / cozy-drive):

- `package.json` script: `cozyPublish` = `cozy-app-publish --token $REGISTRY_TOKEN --prepublish downcloud`.
- Copy `.github/workflows/ci-cd.yml` (lint → build → publish) and
  `create-bump-pr.yml` (version bump PR).
- **Channels are driven by git ref:** push to `master` → **dev**; tag `X.Y.Z` →
  **stable**; tag `X.Y.Z-beta.N` → **beta**.
- **Secrets to provide (human):** `REGISTRY_TOKEN` (issued for the registry editor) and
  `DOWNCLOUD_SSH_KEY` (the `downcloud` prepublish pushes the build over SSH).
- **Reserve the slug + editor on the registry** before the first publish.

## 6. Production pitfalls — CSP

Locally the stack is often served with **`--disable-csp`**; production enforces a
**strict CSP** (`connect-src` / `font-src` limited to self). Anything that works locally
but calls an external origin will break in production.

- **Remedy (real cozy-drive pattern): self-host external assets** — fonts, wasm,
  scripts — instead of loading them from a CDN. CSP is enforced by cozy-stack; the app
  cannot whitelist origins itself.
- **Coquille:** confirm the service URL (`client_url_flag`) is reachable under the
  production CSP.
- Validate under a CSP-enabled environment (`twake-cozy-dev-env`), never trust local
  `--disable-csp`.

## 7. Don't forget

`.nvmrc`, i18n/locales, theming (twake-mui first, cozy-ui fallback — see
`twake-react-conventions`), `README`, `LICENSE` (AGPL-3.0 like the Twake wrappers),
`icon`/assets.

## Boundaries

- Run/test locally → `twake-cozy-dev-env`.
- Branch, commit, PR → `twake-git-conventions`.
- Write the app code → the `twake-*-conventions` skills.
