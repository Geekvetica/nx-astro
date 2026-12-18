---
covers: ['nx-astro/src/executors/build/**']
verified: dbd1347 2026-12-18
status: as-found
---

# Build executor

`@geekvetica/nx-astro:build` runs `astro build` for one project and can write a deployable `package.json` and lock file beside the output. The user guide is [executors.md](../executors.md#build-executor); the options are in [`schema.json`](../../nx-astro/src/executors/build/schema.json).

## How it works

1. It takes the project root from `options.root`, or else from the project configuration.
2. It copies the workspace's Astro versions into the project's `package.json` ([Astro dependency sync](astro-dependency-sync.md)).
3. It runs `astro build --root <project>` through the workspace's package manager ([`command-builder.ts`](../../nx-astro/src/utils/command-builder.ts)), from the workspace root, passing `outputPath` as `--outDir` and the other flags as given.
4. With `generatePackageJson`, and only after a successful build, it writes `package.json` (from `createPackageJson` of `@nx/js`) and a lock file (`createLockFile`, none for Bun) to `outputPath`, resolved against the project root. Without `outputPath` it writes them to `<project>/dist`, whatever `outDir` says in `astro.config.*`.

## Invariants and contracts

- The inferred and generated `build` target caches `{workspaceRoot}/dist/{projectRoot}` and hashes `{projectRoot}/package.json` ([`task-builder.ts`](../../nx-astro/src/utils/task-builder.ts)). The generators set `outDir` to that directory, so the build output is cached; files written elsewhere are not.
- The executor never throws: every failure is logged and returned as `{ success: false, error }`.
- The command output has no size limit (`maxBuffer: Infinity`), so a verbose build cannot fail on the 1 MiB default.

## Failure modes

- With `generatePackageJson` and no `outputPath`, the artifacts land in `<project>/dist`, outside the cached output, while the site itself goes to `outDir` (issue #266).
- The dependency sync changes `package.json` on the first build of a project whose Astro versions differ from the workspace's, so the second build misses the cache (issue #266).
