---
status: accepted
date: 2026-12-23
area: import-generator
covers: ['nx-astro/src/generators/import/**']
---

# DEC-TECH-004

**An imported project passes `tsc -b` and keeps its own Astro preset**

Supersedes: -

## Context

The import generator adds each project to the root `tsconfig.json` references, but its config had the problems that [DEC-TECH-003](DEC-TECH-003-generated-apps-pass-tsc-build.md) fixed for generated apps, so one import could make `tsc -b` fail for the whole workspace ([#324](https://github.com/Geekvetica/nx-astro/issues/324)). It also dropped the project's `extends`. The alternative was to give every imported project `astro/tsconfigs/strict`, as generated apps get.

## Decision

- An imported project extends the root config and then the `astro/tsconfigs/*` preset it already had, also when it was inherited through a local config. Without one it gets `astro/tsconfigs/base`. The owner chose this over always using `strict`, which can surface new type errors in imported code.
- It sets `baseUrl` only when the root config does, as in DEC-TECH-003.
- The e2e suite runs a plain `tsc -b` with an imported project in the root references.

## Consequences

- An imported project whose code has no type errors passes `tsc -b`, and the import gives it no stricter preset than it had. The workspace's own options and TypeScript version still apply, so a workspace on TypeScript 6, where `strict` is on by default, can still check more than before.
- Its other compiler options, and any non-Astro config it extended, are still dropped.
- Projects imported before are not changed. In a workspace whose root config sets `baseUrl`, `tsc -b` still fails on TypeScript 6.
