---
name: twake-chat-b2b-b2c
description: "Use when changing Twake Chat or what talks to it: the Chat web or mobile app, a chat side service, ToM, the Twake Chat n8n nodes, a bot, or a service that publishes or consumes chat events. Makes the change work both for the people without an organization (B2C) and for each organization (B2B)."
---

# Twake Chat in B2C and B2B

Twake Chat runs in two modes at once, and every change works in both:

- B2C: the people without an organization share one Matrix homeserver, on the domain of the platform.
- B2B: each organization has its own homeserver on its own domain, with its own chat side services.
- The SSO, the directory, the webhook gateway and n8n are shared by everyone: one instance sees people of every organization and of B2C.

## Who is who

- A localpart (the name before the `:`) can exist in two organizations and in B2C. Name a person by their full Matrix ID, or by their uuid with their organization, never by the localpart alone.
- Find the homeserver from the person's domain (the domain of their organization, or the platform's for B2C) and its Matrix well-known. A homeserver URL set once in config serves one organization only.
- Read the organization from the SSO token (`org_id`) or the directory, never from what the client sends.
- No organization means B2C: write and test that branch on purpose.
- When in doubt, refuse, and log the refusal with its reason. A silent refusal looks like a feature that works and receives nothing.

## Shared services

- Check the organization at every entry: a token, an event, a subscription. An event of an organization only reaches people of that organization.
- A directory lookup stays in the branch of the organization. Two entries found means nobody, not the first one.
- A message can come from another organization, or from B2C, over federation. Decide what the feature does with it and write it in the PR.

## Deploying

- B2C settings live in the shared deployment configuration. An organization's come from what the control plane renders for it. A setting added on one path does not reach the other.
- An existing organization gets a new setting only when the control plane renders it again (at its next update). Say in the PR how the existing ones get it.
- A setting that needs a new image follows `twake-backward-compatibility`.

## Tests

Use two organizations and one B2C account, with the same localpart in both organizations. Check that each person gets their own data, and that every cross is refused: one organization to the other, an organization to B2C, B2C to an organization.

## The PR

The PR says what happens in B2C and in B2B. "B2C only" is fine when the PR says so and a B2B person gets a clear message instead of silence, such as a trigger that refuses to activate and says the Chat of their organization does not support it yet.
