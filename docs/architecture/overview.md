---
covers: ['nx-astro/**', 'nx-astro-e2e/**', 'apps/**', 'tools/**']
verified: 36219f2 2026-12-18
status: as-found
---

# Overview

This repository builds one product, the npm package `@geekvetica/nx-astro`, and two projects around it: an end-to-end suite that tests the package as a user installs it, and the public site that presents and documents it.

## How it works

| Project                               | Uses the plugin as                                                                                                                 | Leaves the repository as                                              |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| [`nx-astro`](../../nx-astro/)         | -                                                                                                                                  | The npm package, staged by `release.yml` and approved by a maintainer |
| [`nx-astro-e2e`](../../nx-astro-e2e/) | A tarball of `dist/nx-astro`, installed in a new workspace outside the repository                                                  | Nothing                                                               |
| [`site`](../../apps/site/)            | Its own source: [`nx.json`](../../nx.json) registers the plugin, and `tsconfig.base.json` maps its name to `nx-astro/src/index.ts` | The container image `ghcr.io/geekvetica/nx-astro-site`                |

The plugin itself has three parts:

- **Inference** ([`plugin.ts`](../../nx-astro/src/plugin.ts), [`dependencies.ts`](../../nx-astro/src/dependencies.ts)): finds `astro.config.*` files, gives each project its targets, and reports imports inside `.astro` files to the Nx graph, which Nx does not detect itself.
- **Executors** ([`executors/`](../../nx-astro/src/executors/)): run the Astro CLI (and Vitest for `test`).
- **Generators** ([`generators/`](../../nx-astro/src/generators/)): `init`, `application`, `component` and `import`.

## Invariants and contracts

- Both other projects name `nx-astro` in `implicitDependencies`, so a plugin change affects them.
- `nx-astro/package.json` is the only source of the version and of the supported Nx and Astro ranges. The site reads it at build time; see [Plugin package](../technical/plugin-package.md).
- The generator and executor schemas are the contract of the site's reference pages: `site:verify` fails when an option is missing there.
- A site failure must not block a plugin release, so the release workflow never builds the site.

## Why it is built this way

- The site runs on the plugin's source, so a broken plugin breaks a real Astro app in this repository, not only a fixture. The cost is that the site cannot show that the published package works. The end-to-end suite does that, from a tarball.
- The plugin's original design is in [architecture.md](../architecture.md). It is a long guide from before this map; check its claims against the code.

## Operating and changing it

- [Setup](../maintenance/setup.md) has the workspace config and the checks, [Operations](../maintenance/operations.md) the workflows.
