---
name: twake-javascript-conventions
description: Use when writing or reviewing JavaScript/TypeScript in Twake/Cozy projects. Enforces async/await over Promise chains, null over undefined, error handling contract (null / typed result / throw), function declaration style, strict equality, `export default` for React components (styled sub-parts in their own file) and named exports for everything else, date handling via Intl/date-fns (never moment.js), AppLinker for redirections (never window.location), business-logic-only comments, and ESM package publishing (relative imports with .js, JSON import attributes, a Node import check in CI).
---

# JavaScript Conventions (Twake / Cozy)

Apply these rules when writing or modifying JavaScript or TypeScript in any Twake or Cozy project.

## Syntax

### Private members

`#` prefix. Never `_` convention. `#` has native runtime enforcement.

```js
class ConnectionPool {
  #connections = [];
}
```

### Equality

Always `===` / `!==`. Never `==` / `!=`.

Null-or-undefined check: `value === null || value === undefined`. Never rely on loose equality for this.

### Function declaration style

- Every function is a `const` + arrow function: top-level helpers, exported functions, callbacks and closures alike. Never the `function` keyword.
- In a `.tsx` file, write a single type parameter as `<T,>` so the parser does not read it as JSX.

```js
const processOrder = (order) => {
  const valid = order.items.filter((item) => item.isAvailable);
  return valid.map((item) => item.price * item.quantity);
};
```

### Exports

**Helpers, hooks, constants and types: named exports only, never `export default`.** A named export forces every import site to use the same identifier, so the symbol stays greppable and IDE "find references" / auto-import stay reliable. A default export can be renamed arbitrarily at each import, scattering aliases and making the method impossible to trace across the codebase.

```js
// ✅ Good — one canonical name everywhere
export const fetchUser = (id) => { ... };
export const MAX_RETRIES = 3;

import { fetchUser } from './user';

// ❌ Forbidden — each caller invents a name, the symbol becomes untraceable
export default function (id) { ... }

import whateverName from './user';
```

Re-exports follow the same rule: `export { fetchUser } from './user'`, never `export { default } from './user'`.

React components are the exception: **a component uses `export default` and is imported without braces.** A styled sub-part (a `styled()` element) gets its own file with its own default export. Helpers, hooks, types and other values in a component's folder stay named exports.

```jsx
// UserCard.jsx
import UserCardRoot from './UserCardRoot';

const UserCard = ({ user }) => <UserCardRoot>{user.name}</UserCardRoot>;

export default UserCard;

// UserCardRoot.jsx
const UserCardRoot = styled('div')(({ theme }) => ({ padding: theme.spacing(2) }));

export default UserCardRoot;

// Caller
import UserCard from './UserCard';
```

A package entry lists a component by name: `export { default as UserCard } from './UserCard'`.

## Publishing an ESM package

A package published with `"type": "module"` must load in plain Node, with no bundler and no inline on the app side. Node resolves an ESM import by its exact path. A bundler fills in the missing part and hides the defect, then a test run or SSR that loads the package from `node_modules` fails with `ERR_MODULE_NOT_FOUND`.

In the package source:

- Write a relative import with its `.js` extension, also from a `.ts` file: `import { fetchUser } from './user.js'`. Import a directory through its index: `'./drive/index.js'`.
- Import JSON with the attribute: `import fr from './locales/fr.json' with { type: 'json' }`.
- Reference an image through the module URL: `new URL('./logo.png', import.meta.url)`. Bundlers emit it as an asset, Node gets a URL. `tsc` does not copy the image, so the package build copies it into `dist`: the Node check below does not read the file and passes without it.
  Exception: while an app tests the package with Jest in CommonJS (ts-jest does not convert `import.meta`), export a small image as a data URI module instead: `export const logo = 'data:image/png;base64,…'`.
- Ship CSS as its own entry in `exports`, never as `import './x.css'` from the package JavaScript: Node fails with `ERR_UNKNOWN_FILE_EXTENSION`.

Check it:

- TypeScript: set `"module": "nodenext"` and `"moduleResolution": "nodenext"` in the package `tsconfig.json` (`cozy-tsconfig` uses `bundler`). `tsc` then fails on a missing extension (TS2835), a directory import (TS2834) and a JSON import without the attribute (TS1543). JSON imports also need `"resolveJsonModule": true` (`cozy-tsconfig` sets it), or `tsc` stops at TS2732.
- JavaScript that `tsc` does not compile: turn on `node/file-extension-in-import` in `rstack.config.mjs`. `rs lint --fix` adds the extensions.

  ```js
  define.lint(lint => [
    ...react(lint),
    { plugins: ['node'], rules: { 'node/file-extension-in-import': ['error', 'always'] } }
  ])
  ```

- CI, after the build, in the package directory with its peers installed: import every JavaScript entry of `exports` in Node. It is the only check that also catches images and anything the tools above miss.

  ```bash
  node --input-type=module -e "await import('@linagora/twake-utils')"
  ```

## Error handling

**Always return a meaningful value.** Pick the return type by how much information the caller needs:

| Return type | When to use | Example |
|---|---|---|
| `null` | Value is non-existent | `findUser(id): User \| null` |
| Any meaningful type (`string`, `boolean`, `number`, user-defined class, union, …) | Outcome is directly expressible without wrapping | `hasAttribute(name): boolean`, `getLabel(): string`, `parse(): Config` |
| `{ ok: true, value: T } \| { ok: false, error: string }` | Complex outcome where the caller needs data or a reason | `fetchDBRowsWith(col)` |
| `throw` | Internal invariant violated or situation is unprocessable | division by zero, corrupt state |

**`null` — value does not exist:**

```js
const findUser = (id) => {
  const user = db.get(id);
  return user ?? null;
};
```

**Any meaningful type — outcome is directly expressible:**

Return whatever type naturally describes the result: a `string`, `boolean`, `number`, a user-defined class, a union, an array. Reach for a discriminated result only when the caller genuinely needs to distinguish success from failure.

```js
const hasAttribute = (name) => {
  return attributes.includes(name); // boolean is the meaningful value
};

const getLabel = (key) => {
  return LABELS[key] ?? null; // string | null — no wrapper needed
};

const parseConfig = (raw) => {
  return new Config(raw); // user-defined class is the meaningful value
};
```

**Discriminated result — caller needs data and/or a reason:**

```js
const fetchDBRowsWith = async (col) => {
  try {
    const r = await db.query({ col });
    return { ok: true, value: r };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

// caller
const result = await fetchDBRowsWith('email');
if (!result.ok) {
  logger.warn(result.error);
  return;
}
process(result.value);
```

Libraries like [`neverthrow`](https://github.com/supermacro/neverthrow) or an `Either` type are valid project-wide alternatives — they make the error path structurally impossible to ignore. Adopt consistently across a project, not per-file.

**`throw` — unacceptable or unprocessable situation:**

```js
const divide = (a, b) => {
  if (b === 0) throw new Error('Division by zero — caller invariant violated');
  return a / b;
};
```

Preserve cause when rethrowing:

```js
try {
  await syncData();
} catch (err) {
  throw new Error('Sync failed', { cause: err });
}
```

## Async code

**Use `async` / `await`, not `.then()` chains**, except when composing many independent promises with `Promise.all`.

```js
// ✅ Good
const user = await fetchUser(id)
const posts = await fetchPosts(user.id)

// ❌ Avoid
fetchUser(id).then(user => fetchPosts(user.id)).then(...)
```

**Fire-and-forget must have `.catch()`**:

```js
sendAnalyticsEvent(event).catch((e) =>
  logger.warn({ err: e }, 'Analytics event failed'),
);
```

## Null vs undefined

**Return `null` when a value is intentionally absent.** Never return `undefined` on purpose — `undefined` should only appear for unset variables or missing object keys.

```js
// ✅ Good — explicitly "no user found"
const findUser = (id) => users.find(u => u.id === id) ?? null

// ❌ Avoid — ambiguous whether the function even ran
const findUser = (id) => users.find(u => u.id === id)  // returns undefined
```

## Dates

Priority order for date handling:

1. **Native [`Intl` API](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl)** for formatting and locale-aware display.
2. **[`date-fns`](https://date-fns.org/)** for arithmetic, parsing, and comparisons not covered by `Intl`.
3. **Never `moment.js`** — it is deprecated and heavy. Remove it when you touch code that uses it.

```js
// ✅ Good
new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(date)
import { addDays } from 'date-fns'

// ❌ Forbidden
import moment from 'moment'
```

## Redirections

**Use `AppLinker` for in-app and cross-app navigation.** Never rely on `window.location`, `window.open`, or manual URL assembly for Cozy app links — those break sharing, deep-linking, and the mobile native shell.

```js
// ✅ Good
<AppLinker app={{ slug: 'drive' }} href="/#/folder/123">...</AppLinker>

// ❌ Forbidden
window.location.href = 'https://myapp.mycozy.cloud/drive'
```

`window.location` is acceptable only for truly external URLs that are not Cozy apps.

## Comments

**Comment only when truly necessary**: JSDoc for public APIs, or a short note on a hack, workaround, or piece of code that stays non-obvious even after good naming. Everything else — what changed and why, the history of a decision — belongs in the commit message, not in the code. Do not comment obvious code, and do not narrate the change you just made.

```js
// ❌ Useless — the code already says this
// Increment counter by one
counter += 1

// ❌ Useless — this belongs in the commit message, not the code
// Fixed off-by-one bug reported in #482
const debouncedSave = debounce(save, 50)

// ✅ Useful — explains a non-obvious constraint that survives naming
// Backend rejects requests below 50ms apart, so debounce before firing
const debouncedSave = debounce(save, 50)
```

If the comment describes what the code does, or why the current commit changed it, delete it and improve the naming instead.

## Forbidden

- `console.log` in committed code — use a structured logger.
- `==` / `!=`
- Empty `catch` blocks.
- `.then().catch()` chains — use `async/await` + `try/catch`.
- `moment.js` — use `Intl` or `date-fns` instead.
- `window.location` for Cozy app navigation — use `AppLinker`.
- `export default` of a helper, hook, constant or type — use named exports so symbols stay greppable and IDE-refactorable (components use `export default`).
