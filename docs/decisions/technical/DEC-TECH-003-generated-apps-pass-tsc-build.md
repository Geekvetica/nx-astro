---
status: accepted
date: 2026-12-22
area: application-generator
covers: ['nx-astro/src/generators/application/**']
---

# DEC-TECH-003

**A generated app passes `tsc -b` and extends Astro's strict preset**

Supersedes: -

## Context

The application generator adds each app to the root `tsconfig.json` references, but the app's config set no module options, so a plain `tsc -b` in a new workspace failed with hundreds of errors, and with `TS5101` for `baseUrl` on TypeScript 6 ([#318](https://github.com/Geekvetica/nx-astro/issues/318)). The alternative was to document `astro check` as the only supported type check.

## Decision

- A newly generated app passes a plain `tsc -b`, and the e2e suite checks it.
- Its `tsconfig.base.json` extends the root config and then `astro/tsconfigs/strict`. The owner chose `strict` over `astro/tsconfigs/base`.
- It sets `baseUrl` only when the root config does, because TypeScript resolves `paths` against an inherited one.
- `astro check` stays the full type check: `tsc` does not read the code inside `.astro` files.

## Consequences

- `astro check` is stricter in new apps than in apps generated before. Existing apps are not changed.
- In a workspace whose root config sets `baseUrl`, `tsc -b` still fails on TypeScript 6 until the workspace drops the option.
- Imported projects follow [DEC-TECH-004](DEC-TECH-004-imported-projects-keep-their-astro-preset.md): they pass `tsc -b` too, but keep their own preset.
