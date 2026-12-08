---
name: twake-backward-compatibility
description: "Use when a change adds or removes what another Twake service relies on"
---

# Backward compatibility (Twake / Linagora)

Twake services ship independently: a frontend, its side service, the chart that exposes it and the well-known that points to it each reach on-prem, SaaS, dev and staging on their own day, in any order. A change is done when it works against the versions **live today** on every deployment, before and after the other side ships.

Breaking changes are not an option in the apps. A change that needs another service first is written so it does nothing until that service is there.

## 1. Map what the change touches

List every other service the change reads from or writes to: routes, response fields, RabbitMQ messages, well-known keys, env vars, ingress paths. For each one, look up the version live on each deployment in its deploy repo, and check whether it already serves what the change needs.

The step is done when every dependency has a "live everywhere: yes / no" answer read from a deploy repo or a probe, not from memory.

## 2. Gate what is not live everywhere

When a dependency is missing on some deployment, the change keeps the current behaviour until the deployment says the dependency is there:

- Put the new behaviour behind an explicit switch the deployment sets: a well-known key, an env var, a chart value. Absent means the old behaviour.
- Read support only from that switch. A status code, an error or a timeout says nothing about support.
- A paid or restricted feature fails closed only once its switch is on. With the switch off, it behaves as before.

Removing or renaming follows expand then contract: add the new name, ship every consumer that reads it, and remove the old name in a later release.

### Browser calls to another origin

A browser cannot see why a cross-origin call failed. A route the service lacks is answered by the ingress (Traefik, nginx) with a 404 that has no CORS headers, and `fetch` throws the same network error as for an outage. A fallback on "404 means the old service" never runs in a browser.

Before designing on the answers of a cross-origin route, probe it on a live deployment:

```bash
curl -i -X OPTIONS https://<service>/<route> \
  -H 'Origin: https://<app-host>' \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: authorization'
```

Also check that the chart's ingress routes the path at all: charts often expose an allowlist of paths, so a new route needs a chart change too.

A unit test that mocks `fetch` with `{ status: 404 }` proves nothing about this. Verify the call against a running stack before saying the change works.

## 3. State it in the PR

The PR body says, in plain words:

- whether the change is breaking, for which deployment, and why not when it is not;
- the switch, its default, and what each value does;
- the deploy order the switch needs (for example: side service, then chart, then the well-known key), and what happens if a step lands early.

When a review raises a rollout risk, the options go to the person who owns the change. The chosen deploy order is written in the PR.
