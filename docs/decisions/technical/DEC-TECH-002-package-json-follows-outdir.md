---
status: accepted
date: 2026-12-18
area: build-executor
covers: ['nx-astro/src/executors/build/**']
---

# DEC-TECH-002

**`generatePackageJson` writes to `outDir` from the Astro config when `outputPath` is not set**

Supersedes: -

## Context

With `generatePackageJson` and no `outputPath`, the build executor wrote `package.json` and the lock file to `<project>/dist`, while Astro built to `outDir`, which the generators set to `dist/<project>` in the workspace. The artifacts were outside the build output and outside the cached output (#266). Two credible ways out, both named in the issue: document `outputPath` as required with `generatePackageJson`, or find the directory Astro builds to.

## Decision

- The executor writes the artifacts to `outputPath`, else to `outDir` from the Astro config, else to `<project>/dist`.
- It finds the config as Astro does: the `config` option, else the first of `astro.config.{mjs,js,ts,mts,cjs,cts}`. It reads `outDir` with the plugin's regex config parser, only as a top-level string literal.
- Rejected: requiring `outputPath`. It keeps a default that is wrong for every generated project.

## Consequences

- Users who relied on `<project>/dist` without `outputPath` get the artifacts in `outDir` and have to set `outputPath` to keep the old place.
- An `outDir` computed in code is not found, and the artifacts go to `<project>/dist`. The docs tell users to set `outputPath` for such a config.
