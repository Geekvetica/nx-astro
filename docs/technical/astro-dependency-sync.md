---
covers: ['nx-astro/src/utils/sync-astrojs-deps.ts', 'nx-astro/src/utils/sync-astrojs-deps.spec.ts']
verified: dbd1347 2026-12-18
status: current
---

# Astro dependency sync

Astro finds integrations through the `package.json` next to the project, but in this plugin's monorepo layout the versions live in the workspace root `package.json`. [`sync-astrojs-deps.ts`](../../nx-astro/src/utils/sync-astrojs-deps.ts) keeps the project's copy equal to the root's. The user guide is [MONOREPO-COMPATIBILITY.md](../MONOREPO-COMPATIBILITY.md).

## How it works

1. The [build executor](build-executor.md) calls `syncAstrojsDependencies` before every build, with the project root relative to the workspace. The [application](application-generator.md) and [import](import-generator.md) generators call `syncAstrojsDependenciesInTree` on the Nx tree, so a new project starts in sync.
2. Both use `withWorkspaceAstrojsDependencies`, which takes `astro` and every `@astrojs/*` package from the root's `dependencies` and `devDependencies`.
3. When the project's set (from both of its fields) has the same names and versions, it returns nothing and nothing is written.
4. Otherwise it removes those packages from the project's `dependencies` and adds the root's set there. The executor writes the file with two-space indentation and no final newline; the generators write it through the tree.

## Invariants and contracts

- Other dependencies of the project are kept.
- A project without `package.json` is skipped with a warning; the file is read without a separate existence check, so there is no check-then-use race.
- Of the executors, only the build syncs. `dev`, `check` and `preview` do not.
- The executor and the generators must agree on what "in sync" means, so both go through the one pure function.

## Failure modes

- The project's `package.json` is an input of the cached `build` target, so a build that changes it stores its result under the old hash, and the next build misses the cache. The generators prevent this for new projects; it still happens once after the workspace's Astro packages change, and the change should be committed.
