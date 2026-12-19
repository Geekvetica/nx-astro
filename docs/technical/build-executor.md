---
covers: ['nx-astro/src/executors/build/**']
verified: dbd1347 2026-12-18
status: current
---

# Build executor

`@geekvetica/nx-astro:build` runs `astro build` for one project and can write a deployable `package.json` and lock file beside the output. The user guide is [executors.md](../executors.md#build-executor); the options are in [`schema.json`](../../nx-astro/src/executors/build/schema.json).

## How it works

1. It takes the project root from `options.root`, or else from the project configuration.
2. It copies the workspace's Astro versions into the project's `package.json` ([Astro dependency sync](astro-dependency-sync.md)).
3. It runs `astro build --root <project>` through the workspace's package manager ([`command-builder.ts`](../../nx-astro/src/utils/command-builder.ts)), from the workspace root, passing `outputPath` as `--outDir` and the other flags as given.
4. With `generatePackageJson`, and only after a successful build, it writes `package.json` (from `createPackageJson` of `@nx/js`) and a lock file (`createLockFile`, none for Bun) to the directory Astro built to: `outputPath`, else `outDir` from the Astro config, else `dist`, each resolved against the project root. It finds the config as Astro does: the `config` option joined to the project root, or the first of `astro.config.{mjs,js,ts,mts,cjs,cts}`, and reads a top-level `outDir` with the plugin's [config parser](../../nx-astro/src/utils/astro-config-parser.ts), which accepts `export default` and `module.exports`. Why it follows `outDir` instead of requiring `outputPath`: [DEC-TECH-002](../decisions/technical/DEC-TECH-002-package-json-follows-outdir.md).

## Invariants and contracts

- The inferred and generated `build` target caches `{workspaceRoot}/dist/{projectRoot}` and hashes `{projectRoot}/package.json` ([`task-builder.ts`](../../nx-astro/src/utils/task-builder.ts)). The generators set `outDir` to that directory, so the build output is cached; files written elsewhere are not.
- The executor never throws: every failure is logged and returned as `{ success: false, error }`.
- The command output has no size limit (`maxBuffer: Infinity`), so a verbose build cannot fail on the 1 MiB default.

## Failure modes

- The parser reads only a top-level string literal; `vite.build.outDir` and an `outDir` computed in code are not found, so the artifacts go to `<project>/dist` while Astro builds elsewhere; set `outputPath` for such a config.
- The dependency sync changes `package.json` when the workspace's Astro versions differ from the project's, for example after an integration was added, and the next build misses the cache once ([Astro dependency sync](astro-dependency-sync.md)).
