---
name: twake-shared-libraries
description: "Use when a Twake backend reads or writes the directory (LDAP), publishes or consumes RabbitMQ messages, checks or requests SSO tokens, sets up its server, database, logs or Sentry, or when reviewing a change that adds its own client for any of these"
---

# Shared libraries (Twake / Linagora)

A Twake backend reaches the directory, RabbitMQ and the SSO, and sets up its server and telemetry, through the libraries the team maintains. They hold what every service needs and gets wrong alone. A fix lands once, in the library, and reaches every service at its next bump.

When a library lacks what you need, add it to the library, release it, and bump the service.

## The directory: ldap-rest

ldap-rest is the only way into LDAP. It owns the schema, the authorization and the lifecycle events.

- Read and write through its REST API. In Node, use [`@linagora/ldap-rest-client`](https://github.com/linagora/ldap-rest-client).
- Follow changes through ldap-rest's lifecycle events on RabbitMQ (`b2b.member.created`, `user.deleted`, ...).
- Load everything at startup through the REST API (`organizations.list()`, then `organizations.listUsers()` page by page), then keep it current with the events.
- When ldap-rest has no route or event for what you need, add it to ldap-rest or its Twake plugin, in its own PR, before the service that uses it.

The service itself holds no LDAP connection: no `ldapts` or `ldapjs` in its dependencies, no bind DN or LDAP password in its config.

## RabbitMQ: `@linagora/rabbitmq-client`

- In Node, publish and consume through [`@linagora/rabbitmq-client`](https://github.com/linagora/rabbitmq-client). Its queue, retry and dead letter setup is the one every service shares.
- The service's code imports the library, never `amqplib`. A test may use `amqplib` to set up broker state the library does not expose.

## Node backends: twake-libs

[twake-libs](https://github.com/linagora/twake-libs) holds the groundwork of a Twake Node backend:

- `@linagora/twake-node-server`: the HTTP server, signal handling and graceful shutdown, Postgres connection and migrations.
- `@linagora/twake-node-telemetry`: the JSON log format, secret masking and Sentry.
- `@linagora/twake-node-oidc`: checking the SSO access tokens the backend receives, and back-channel logout.

A backend starts from these rather than wiring Fastify shutdown, pino or `openid-client` itself.

## Reviewing

A change that adds `ldapts`, `ldapjs`, a direct `amqplib` import, or its own token checking, server bootstrap or logger setup where a library above covers it, is a blocking finding. Ask for the library, whatever the quality of the code around it: polishing a hand-rolled client keeps it.
