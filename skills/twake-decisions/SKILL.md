---
name: twake-decisions
description: Use when a decision is taken on a Twake/Cozy project, by a person or by you while working, and before asking a question or proposing a change.
---

# Decisions log (Twake / Cozy)

Every project keeps its decisions in a log, a `docs/decisions.md` versioned with the code (one or several, see below). A decision missing from the log does not exist: the next agent or developer will not know it and will ask again, or undo it.

## Where the log lives

Take the first case that matches the repository:

- An app with a frontend and a backend (`apps/frontend`, `apps/backend`): one log per side, `apps/frontend/docs/decisions.md` and `apps/backend/docs/decisions.md`.
- A single service, or an app whose backend is not in the repository, even split into workspaces or variants of the same app (`apps/private`, `apps/public`, `common`): one log at the root, `docs/decisions.md`.
- A library monorepo, whose packages are published on their own (twake-ui, twake-libs, cozy-libs): one log per package, for example `packages/twake-mui/docs/decisions.md`.
- A repository of several distinct apps, not variants of one app, and packages (twake-phone: `apps/gateway`, `apps/web`, `apps/workplace`, `packages/*`): one log per app and per package, for example `apps/gateway/docs/decisions.md`.
- twake-tools: not decided, ask Crash-- (CTO) before creating a log.

The front and back app, the library monorepo and the repository of several apps are multi-log repositories, and each side, package or app that keeps a log is a part. In a multi-log repository:

- Search the log of the part you change, and the logs of the other parts your change reaches. In the other logs, also find the entries whose Scope line names your part (for example `grep -n "twake-mui" packages/*/docs/decisions.md`): a decision that touches several parts is written only once.
- Write a decision in the log of the part it touches. When it touches several, write it once, in the log of the main one, and name the others in its Scope line.
- Keep the root free of `docs/decisions.md`. A part with no log gets its own (see below).

## Before asking or proposing

Search the log before you ask a question, propose a change, or reopen a choice. If a decision answers it, follow the decision and cite it. To challenge it, say which entry you challenge and why; a new decision then replaces it (see below).

## What is a decision

A decision is a rule that the next changes must follow, and that reading the code does not give. For example:

- Product or design: every modal of the app can be dragged, so the next modal is draggable too.
- Tech: no optimistic update, the screen waits for the update to come back on the websocket channel.

Record a choice only when it passes both tests:

- It is a rule for changes other than the one that carries it: a product or design rule, a behaviour that several screens share, a contract with another app or service, the architecture, the infrastructure. Ask who would need the entry: someone writing a different feature later, or only someone reading this same code. Only the first makes a decision.
- It was chosen among real options. Someone settled it (the product owner or a maintainer answers a question, the designer sets a rule, a review settles a point: a reviewer asks for X, the author agrees or argues, the outcome is the decision), or you had to pick one way over another that would also have worked.

Most changes add no entry. The log being mandatory means you search it and record the decisions that are taken, not that every commit or PR adds one. These are not decisions, they belong in the commit message and in a test:

- a bug fix, or a change that brings back the behaviour that was already intended;
- what the change does, or how it does it: an entry that restates the diff or the commit message;
- a step that a library or its upgrade requires (an import, a renamed option, a configuration line);
- what the change costs the consumers of a package: write it in the commit message, with a `BREAKING CHANGE:` footer when it breaks them;
- a choice that stays inside the code of the change: naming a helper, splitting a component into two files, picking `map` over a loop.

When you hesitate, do not write the entry: say in your report that you wrote none and why, so a person can ask for one.

Write the entry in the log in the same commit (or at least the same PR) as the change it explains. A decision taken with no code change (a question answered, a change refused) gets its own commit.

Create the log if the project (in a multi-log repository, the part) has none, with a `# Decisions` title and one line saying it is append-only.

## Entry format

```markdown
## 2026-11-20, [UX] Moving a file to the trash shows Undo

- Decision: moving a file to the trash happens at once and shows a snackbar with an Undo action, with no confirmation dialog.
- Decided by: Alice Martin (design), [review comment](https://example.com/org/app/pull/42#comment-1)
- Why: the trash already makes the action reversible, so a dialog only slows the user down.
- Scope: desktop and mobile, file list and file viewer.
```

- Title: `## YYYY-MM-DD, [Category] short title`. The date is the day of the decision.
- Decision: one sentence, present tense, the rule as it now stands.
- Decided by: who settled it, and a link to the source that states the choice (PR, review comment, message). Link an issue only when the issue itself states the choice, never one that only names the task: a choice made while coding cites its PR, even when the PR delivers one step of an issue. When the source has no public link (a call, a private chat), name the person, the channel and the date. When you settled it alone, write `agent (session <id or PR link>), to be confirmed by <who>`, naming the person who must confirm it (the maintainer, or the designer for UX and UI).
- Why: one line.
- Scope: desktop, mobile or both, and the screens or modules it covers. In a multi-log repository, also the other parts it touches.

A question still waiting for an answer is an entry too: title `## YYYY-MM-DD, [Category] Pending: short title`, the options instead of the decision, and who must decide. When it is settled, write a new entry whose Decision line starts with `Replaces the pending question of YYYY-MM-DD, "<title>".`

## Categories

Every entry has exactly one. When a decision spans two, take the one that dominates, or write two entries.

- UX: how the user goes through a task (flows, confirmations, defaults, focus). Example: a new message opened with its recipients puts the focus on the subject.
- UI: how something looks (colour, spacing, typography, icons, layout). Example: destructive actions show their label and icon in the error colour of the theme.
- Product: what the product does or does not do, and for whom. Example: remote images load by default, blocking them is a setting.
- Architecture: how the code is split and talks to other systems (modules, contracts, data flow). Example: apps reach each other through intents, never through direct calls.
- Infra: how it is built, deployed and run (CI, images, charts, environments). Example: the image reads its configuration from mounted JSON files.
- Tech: a library, tool or coding choice inside a module. Example: TanStack Query for server state, no Redux.

## Append only

Add entries at the end of the log and leave past entries as they are, wrong ones included. When a decision changes, write a new entry whose Decision line starts with `Replaces the decision of YYYY-MM-DD, "<title>".` The old entry stays as history.

## AGENTS.md line

A project with one log at its root has this line in its `AGENTS.md`:

```markdown
- Decisions: `docs/decisions.md`, mandatory. Search it before asking a question or proposing a change; record every decision there, in the commit that applies it (skill `twake-decisions`).
```

A multi-log repository names where its logs live (`apps/frontend/docs/decisions.md` and `apps/backend/docs/decisions.md`, or `packages/*/docs/decisions.md`, `apps/*/docs/decisions.md`) and has this line instead:

```markdown
- Decisions: each package or app keeps its own `docs/decisions.md` (`packages/*/docs/decisions.md`, `apps/*/docs/decisions.md`), mandatory, none at the repo root. Search the log of the package or app you change before asking a question or proposing a change; record every decision in the log of the package or app it touches (the main one when it touches several, the others in its Scope line), in the commit that applies it (skill `twake-decisions`).
```

An app with a frontend and a backend writes it per side:

```markdown
- Decisions: the frontend keeps its decisions in `apps/frontend/docs/decisions.md` and the backend in `apps/backend/docs/decisions.md`, mandatory, none at the repo root. Search the log of the side you change before asking a question or proposing a change; record every decision in the log of the side it touches (the main one when it touches both, the other in its Scope line), in the commit that applies it (skill `twake-decisions`).
```
