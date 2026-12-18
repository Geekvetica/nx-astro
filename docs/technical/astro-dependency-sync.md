---
covers: ['nx-astro/src/utils/sync-astrojs-deps.ts', 'nx-astro/src/utils/sync-astrojs-deps.spec.ts']
verified: dbd1347 2026-12-18
status: as-found
---

# Astro dependency sync

Astro finds integrations through the `package.json` next to the project, but in this plugin's monorepo layout the versions live in the workspace root `package.json`. [`sync-astrojs-deps.ts`](../../nx-astro/src/utils/sync-astrojs-deps.ts) keeps the project's copy equal to the root's. The user guide is [MONOREPO-COMPATIBILITY.md](../MONOREPO-COMPATIBILITY.md).

## How it works

1. The [build executor](build-executor.md) calls `syncAstrojsDependencies` before every build, with the project root relative to the workspace.
2. It takes `astro` and every `@astrojs/*` package from the root's `dependencies` and `devDependencies`.
3. When the project's set (from both of its fields) has the same names and versions, it writes nothing.
4. Otherwise it removes those packages from the project's `dependencies`, adds the root's set there, and writes the file with two-space indentation and no final newline.

## Invariants and contracts

- Other dependencies of the project are kept.
- A project without `package.json` is skipped with a warning; the file is read without a separate existence check, so there is no check-then-use race.
- Only the build syncs. `dev`, `check` and `preview` do not.

## Failure modes

- The project's `package.json` is an input of the cached `build` target, so the build that changes it stores its result under the old hash, and the next build misses the cache.
