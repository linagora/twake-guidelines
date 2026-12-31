# Twake Guidelines

Linagora Twake / Cozy coding guidelines, packaged for AI coding agents.
Install once per project and your agent automatically follows Twake conventions.

Works with:

- [**Claude Code**](https://docs.claude.com/en/docs/claude-code/overview) — via the native plugin system, with per-skill auto-triggering.
- [**OpenCode**](https://opencode.ai) — via its plugin system, with per-skill auto-triggering.

## Install

### Claude Code

Inside any Twake / Linagora project, from the Claude Code prompt:

```
/plugin marketplace add linagora/twake-guidelines
/plugin install twake-guidelines@twake-guidelines
/plugin list
```

Claude will auto-trigger the relevant skill based on what you are working on (a React file triggers `twake-react-conventions`, a commit triggers `twake-git-conventions`, and so on). No manual activation needed.

**Update / uninstall:**

```
/plugin update twake-guidelines@twake-guidelines
/plugin uninstall twake-guidelines@twake-guidelines
```

### OpenCode

**Plugin (recommended)**

Add to your global `~/.config/opencode/opencode.json` or a project's `opencode.json` to register :

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["twake-guidelines@git+https://github.com/linagora/twake-guidelines.git"]
}
```

OpenCode will auto-trigger the relevant skill based on what you are working on (a React file triggers `twake-react-conventions`, a commit triggers `twake-git-conventions`, and so on). No manual activation needed.

**Alternative: selective rules loading**

Without the plugin, point `instructions` at the specific files you want:

```json
{
  "instructions": [
    "https://raw.githubusercontent.com/linagora/twake-guidelines/main/skills/twake-react-conventions/SKILL.md",
    "https://raw.githubusercontent.com/linagora/twake-guidelines/main/skills/twake-frontend-testing/SKILL.md",
    "https://raw.githubusercontent.com/linagora/twake-guidelines/main/skills/twake-git-conventions/SKILL.md"
  ]
}
```

## What's included

| Skill | Applies to | Summary |
|---|---|---|
| `twake-react-conventions` | React / JS frontend | Functional components, twake-mui first then cozy-ui, inline style only as a one-property last resort |
| `twake-javascript-conventions` | JS / TS | async/await, null over undefined, Intl/date-fns (not moment), AppLinker |
| `twake-typescript-conventions` | TS | Delta over the JavaScript conventions: explicit and exported types, type vs interface, unknown in catch, satisfies, strict mode, string unions over enums, no any / @ts-ignore |
| `twake-javascript-naming` | JS / TS | Function prefixes, cozy-client query `as`, import order |
| `twake-frontend-testing` | Frontend tests | testing-library, data-testid, queryBy, colocated specs, no snapshots |
| `twake-prune-tests` | All stacks | Delete tests that guard no behaviour: tied to the past, to nothing, or to the implementation; duplicates; production code only tests used |
| `twake-frontend-lib-workflow` | React apps consuming cozy-* / twake-* libs | No hand-edits to `node_modules`, yarn link / rlink via cozy-libs monorepo |
| `twake-cozy-client` | Apps querying a Cozy stack | No direct collection access, Q() + useQuery/client.query, shared queries module, alias naming, mandatory fetchPolicy, sortBy/indexFields invariants |
| `twake-git-conventions` | All stacks | Conventional Commits, atomic commits, structured PR workflow with TLDR / Context / Approach / Technical points bodies |
| `twake-start` | All stacks | Sync the detected default branch (main or master), pull, cut a feat/fix/chore branch before writing code |
| `twake-cozy-dev-env` | Cozy-web local dev | Boot cozy-stack + CouchDB + SSO via twake-workplace-docker, serve the locally-watched app, provision via SCIM, seed via ACH |
| `twake-package-manager-audit` | Any npm / yarn / pnpm project | Detect the package manager, clear audit vulns by upgrading real deps only (no overrides/resolutions), defer the rest, one PR per project |
| `migrate-to-twake-mui` | cozy-ui to twake-mui migration | One component per PR: move MUI v4 overloads to v9 theme overrides, port the cozy-ui doc examples to Storybook and Argos stories, same render |
| `twake-create-app` | New Cozy-web app | Decide pure cozy app vs coquille (external backend) by where the backend lives, scaffold from cozy-app-template, wire mandatory Sentry on sentry.linagora.com (DSN, release, source maps through twake-feedback), set up registry publish CI (cozy-app-publish, REGISTRY_TOKEN, tag-driven channels), watch prod CSP |
| `twake-react-app` | Twake React front-end apps | React 19, twake-mui only (local `@/ds/` for gaps), TanStack Query or cozy-client by backend, Rsbuild, React Router, hexagonal layout, twake-i18n in 7 languages, mandatory OIDC, RGAA / EN 301 549, dockerised self-testing stack |
| `twake-app-integrations` | Apps that need another app | Apps never know each other: cozy-stack intents through cozy-interapp (and twake-sdk outside the stack) when another app acts for the user, manifest declaration, handler page, caller; RabbitMQ to sync data |
| `twake-mobile-login` | Mobile apps | Three-entry welcome screen, system in-app browser (never a WebView), app-specific redirect scheme, SSO discovery, Cozy Stack token through the cloudery or token exchange |
| `twake-mobile-universal-links` | Mobile apps | Universal links / App Links on `links.twake.app`: shared `.well-known` files on the registry, Android intent filter, iOS associated domains, cloudery allowlist, server side deployed first |
| `twake-backward-compatibility` | Changes another service or a deployment depends on | Works with what is live on every deployment today: dependencies count as missing without proof, missing ones sit behind an explicit switch (never inferred from a 404, especially across origins), contracts change additively then expand and contract, the PR states why it is not breaking and the deploy order |
| `twake-shared-libraries` | Twake backends | LDAP only through ldap-rest (REST via `@linagora/ldap-rest-client`, or its lifecycle events), RabbitMQ only through `@linagora/rabbitmq-client`, server, logs and SSO tokens through twake-libs; a hand-rolled client is a blocking review finding |
| `twake-release` | Releasing a service, app or library | Tag format read from CI, a version bumped by hand only gets tagged, version commit straight to `main`, publish run watched until green, production fixes from a maintenance line |
| `twake-deploy` | Deploying to dev, staging or production | Dev, then staging, then production, verified at each stop; new config, secrets, order and data steps collected first; every diff line explained; apply jobs played from the child pipeline, never waited on through the bridge; production stops at the merge request; verified through the feature, and read-only through the cluster when there is access; secrets written with `bao`, never read |
| `twake-helm-chart` | Helm chart changes | Chart change first (default off, credentials in a Secret, checksum annotations, version always bumped since CI force-moves tags), `jsonPatches` only as a stopgap with its caveats, chart versions diffed before a bump |
| `twake-bender-scripts` | Bender instance administration | Agent never calls the Bender API nor sees a token: writes curl scripts (app updates, source changes, context and instance flags) the user runs and pastes back |
| `twake-figma-mockups` | Figma mockups | Library Twake instances only, colours and spacing bound to its variables, its text styles and icons, an audit before handing over |
| `twake-decisions` | All projects | Only the decisions a person took go in `docs/decisions/`, one file each (not a bug fix, nor what the diff already says), append-only, in the commit that applies them, with a category, who decided and the source; searched before asking or proposing |
| `twake-before-coding` | Tasks for someone outside the Twake dev team | Before any code: bug fix or small feature goes to code, a cross-app feature through intents follows `twake-app-integrations`, any other cross-app feature starts with an ADR on linagora/twake-adr |
| `twake-ux` | UI of every Twake app | UX rules: every feature at phone, tablet and desktop sizes; destructive actions in the theme's red, last in menus, Undo snackbar or confirmation dialog; contrast theme as a platform setting; open questions for the designer |
| `twake-app-release` | Cozy/Twake web app releases (Drive, Home, Notes) | Validate and prepare grouped release notes, then publish betas and stable releases with cozy-app-release and monitor GitHub Actions |
| `twake-chat-b2b-b2c` | Twake Chat and what talks to it | Every change works for B2C (one shared homeserver) and for each organization (its own homeserver): a person named by full Matrix ID or uuid with organization, homeserver found from their domain, organization read from the SSO or the directory, refusals logged, checked at every entry of a shared service, both deployment paths, tests with the same localpart in two organizations, the PR says what each mode does |

### Planned

- `frontend-dependencies` — library dependency rules (peerDependencies, no Material-UI)
- `java-conventions` — Spring / Quarkus patterns
- `go-conventions` — project layout, error handling
- `ci-deployment` — Travis / GitHub Actions, feature flags
- `rabbitmq-messages`: syncing data between apps over RabbitMQ (exchanges, message format, naming)

## Contributing

Each skill lives in `skills/<name>/SKILL.md` with YAML frontmatter (`name`, `description`). The `description` field decides when Claude Code auto-triggers the skill — be specific about the trigger context.

A skill too large for one file can keep supporting material in `skills/<name>/references/`, and link to it with a plain relative path (`references/foo.md`).

### Evals

A skill can prove its rules with live evals in `skills/<name>/evals/evals.json`: each case gives an agent a task, then checks its answer. See `skills/twake-decisions/evals/` for an example.

On a pull request that changes a skill or its evals, the `Skill live evals` workflow runs the cases of that skill on Claude Code with [SkillEvaluator](https://github.com/NVIDIA/SkillEvaluator), three attempts per case, and fails when the result is not PASS. Each attempt is a paid agent session, so keep the cases few and prefer deterministic `checks` to judged `assertions`.

To run them locally, with Docker running and `ANTHROPIC_API_KEY` set:

```bash
uv tool install --python 3.13 "skillevaluator[tier3]==1.2.1"
SKILL_EVAL_LLM_PROVIDER=anthropic skillevaluator tier3 evaluate skills/<name> --agents claude-code --env-mode docker --skip-baseline
```

### What should go here?

It is generic Twake conventions (git, React, JavaScript/TypeScript, testing)?

It is about using correctly libraries (correct usage of cozy-client, cozy-ui, twake-mui, etc)?

**It goes here.**

It is related to a particular _repository_ (like how to run tests in twake-drive, architecture of twake-drive) .

**It goes in the repository itself.**

## Commands

OpenCode commands — reusable agent prompts that can be invoked from the CLI. Copy the `commands/` folder into your project or reference individual files via `opencode.json`:

```json
{
  "commands": [
    "https://raw.githubusercontent.com/linagora/twake-guidelines/main/commands/locales.md"
  ]
}
```

## Layout

```
twake-guidelines/
├── .claude-plugin/
│   ├── plugin.json             # Claude Code plugin manifest
│   └── marketplace.json        # Claude Code marketplace manifest
├── commands/                   # OpenCode commands — reusable agent prompts
│   └── locales.md              # Propagate EN locale changes to other languages
├── skills/                     # Source of truth — per-skill files
│   ├── twake-react-conventions/SKILL.md
│   ├── twake-javascript-conventions/SKILL.md
│   ├── twake-typescript-conventions/SKILL.md
│   ├── twake-javascript-naming/SKILL.md
│   ├── twake-frontend-testing/SKILL.md
│   ├── twake-prune-tests/SKILL.md
│   ├── twake-frontend-lib-workflow/SKILL.md
│   ├── twake-cozy-client/SKILL.md
│   └── twake-git-conventions/SKILL.md
│   └── twake-start/SKILL.md
│   └── twake-cozy-dev-env/SKILL.md
│   └── twake-package-manager-audit/SKILL.md
│   └── twake-create-app/SKILL.md
│   └── twake-react-app/SKILL.md
│   └── twake-app-integrations/SKILL.md
│   └── twake-mobile-login/SKILL.md
│   └── twake-mobile-universal-links/SKILL.md
│   └── twake-backward-compatibility/SKILL.md
│   └── twake-shared-libraries/SKILL.md
│   └── migrate-to-twake-mui/SKILL.md
│   └── twake-release/SKILL.md
│   └── twake-deploy/SKILL.md
│   └── twake-helm-chart/SKILL.md
│   └── twake-bender-scripts/SKILL.md
│   └── twake-figma-mockups/SKILL.md
│   └── twake-decisions/SKILL.md
│   └── twake-ux/SKILL.md
│   └── twake-before-coding/SKILL.md
│   └── twake-chat-b2b-b2c/SKILL.md
├── README.md
└── LICENSE
```

## License

MIT — see [LICENSE](./LICENSE).
