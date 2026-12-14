---
name: twake-backward-compatibility
description: "Use when a change could break another Twake service or a deployment"
---

# Backward compatibility (Twake / Linagora)

Twake services ship independently: a frontend, its side service, the chart that exposes it and the well-known that points to it each reach on-prem, SaaS, dev and staging on their own day, in any order. Every change to a deployed service is backward compatible: it works against the versions **live today** on every deployment, before and after the other side ships.

Published packages are the one place a breaking change is allowed, with the `BREAKING CHANGE:` footer of `twake-git-conventions`.

## 1. Map what the change touches

List every other service the change reads from or writes to: routes, response fields, RabbitMQ messages, well-known keys, env vars, ingress paths. For each one, answer "live everywhere: yes / no" for the deployments you can check.

A yes needs proof: a probe of the live endpoint, or the deploy repo of each deployment you can read. A deployment you cannot check answers no. Installs you cannot see, such as a customer's on-prem, get the minimum version of the dependency, written in the PR and the deploy notes of the change (step 3), so whoever upgrades knows what to upgrade with it.

Live means the image a deployment runs contains the change: read the tag it runs and check the change is in that release. Setting a value the running image does not know (an env var, a new accepted value) breaks or does nothing there, so the value waits for the image.

The step is done when every dependency has an answer and a minimum version.

## 2. Gate what is not live everywhere

A dependency answered no stays off until the deployment says it is there:

- Put the new behaviour behind an explicit switch the deployment sets: a well-known key, an env var, a chart value. Absent means the old behaviour.
- Read support only from that switch. A status code, an error or a timeout says nothing about support.
- A paid or restricted feature fails closed only once its switch is on. With the switch off, it behaves as before.

Contracts change additively:

- Writers add optional fields only. Readers (clients, RabbitMQ consumers) ignore the fields they do not know.
- Removing or renaming follows expand then contract: add the new name, ship every reader of it, remove the old name in a later release.
- A renamed env var: the service reads the old name when the new one is unset or empty, since charts often render every variable, empty ones included. The chart renders both names while older images run, and puts under the old name only values the older images accept.

### Browser calls to another origin

A browser cannot see why a cross-origin call failed. A route the service lacks is usually answered by the ingress (Traefik, nginx) with a 404 that has no CORS headers, and `fetch` throws the same network error as for an outage. A 404 reaches the code only when the ingress forwards the path and the service's own 404 carries CORS headers. Check both with a probe on a live deployment before designing on the answers of a cross-origin route:

```bash
curl -i -X OPTIONS https://<service>/<route> \
  -H 'Origin: https://<app-host>' \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: authorization'
```

Charts often expose an allowlist of paths, so a new route needs a chart change too.

A response written outside the framework (server-sent events, a hijacked reply, a raw stream) skips the headers the framework's hooks set, CORS among them. A cross-origin test covers each kind of response the service sends.

A unit test that mocks `fetch` with `{ status: 404 }` proves nothing about this. Verify the call against a running stack before saying the change works.

## 3. State it in the PR

The PR body says, in plain words:

- "Not a breaking change", and what keeps it compatible: the switch, or expand then contract;
- the switch, its default, and what each value does;
- the minimum version of each dependency, also written in the deploy notes of the repo;
- the deploy order the switch needs (for example: side service, then chart, then the well-known key), and what happens if a step lands early.

When a review raises a rollout risk, ask the user to choose the rollout option and write the chosen deploy order in the PR. The choice is theirs to make, not the agent's.
