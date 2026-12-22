---
covers: ['nx-astro/src/generators/import/**']
verified: 5c0a522 2026-12-22
status: current
---

# Import generator

`nx g @geekvetica/nx-astro:import` copies an Astro project from outside the workspace into it. The [application generator](application-generator.md) creates a new project, or registers one already in the workspace. The user guide is [generators.md](../generators.md).

## How it works

- [`generator.ts`](../../nx-astro/src/generators/import/generator.ts) copies the source project and sets `outDir` to `dist/<projectRoot>` in the workspace, as the application template does. It does so only in an `astro.config.mjs` that does not mention `outDir`; any other config is copied as it is.
- It writes a `package.json` holding only the source's `astro` and `@astrojs/*` versions ([`create-minimal-package-json.ts`](../../nx-astro/src/generators/import/utils/create-minimal-package-json.ts)), and adds all of the source's dependencies to the root `package.json`.
- It then replaces the project's Astro packages with the root's whole set ([Astro dependency sync](astro-dependency-sync.md)). So the project also lists every other `@astrojs/*` package of the workspace, and a version the root already had stays when it is newer.
- Its [`create-project-config.ts`](../../nx-astro/src/generators/import/utils/create-project-config.ts) builds the targets for both generators, so a generated project and an imported one cache the same way.

## Invariants and contracts

- The build output goes to `{workspaceRoot}/dist/{projectRoot}`, the cached output of the `build` target. Changing how `outDir` is set breaks caching.
- The generator writes only to the Nx tree; nothing reaches the disk before Nx commits it.
- The project's `package.json` leaves the generator in sync with the root, so the first build does not change it and the second build hits the cache.

## Failure modes

- Astro packages added to the workspace after the import reach the project's `package.json` only with the next build, which then changes the file once.
