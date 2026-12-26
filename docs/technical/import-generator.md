---
covers: ['nx-astro/src/generators/import/**']
verified: 5c18e84 2026-12-26
status: current
---

# Import generator

`nx g @geekvetica/nx-astro:import` copies an Astro project from outside the workspace into it. The [application generator](application-generator.md) creates a new project, or registers one already in the workspace. The user guide is [generators.md](../generators.md).

## How it works

- [`generator.ts`](../../nx-astro/src/generators/import/generator.ts) copies the source project and sets `outDir` to `dist/<projectRoot>` in the workspace, as the application template does. It does so only in an `astro.config.mjs` that does not mention `outDir`; any other config is copied as it is.
- It writes a `package.json` holding only the source's `astro` and `@astrojs/*` versions ([`create-minimal-package-json.ts`](../../nx-astro/src/generators/import/utils/create-minimal-package-json.ts)), and adds all of the source's dependencies to the root `package.json`.
- It replaces the project's `tsconfig.json` and `tsconfig.base.json` ([`create-hybrid-tsconfig.ts`](../../nx-astro/src/generators/import/utils/create-hybrid-tsconfig.ts)). Of the old config it keeps the aliases, merged with the workspace's, and the `astro/tsconfigs/*` preset, both also when inherited through a local config; other options are dropped. A project without a preset gets `base` ([DEC-TECH-004](../decisions/technical/DEC-TECH-004-imported-projects-keep-their-astro-preset.md)). The root `tsconfig.json` always gets a reference to the project.
- It then replaces the project's Astro packages with the root's whole set ([Astro dependency sync](astro-dependency-sync.md)). So the project also lists every other `@astrojs/*` package of the workspace, and a version the root already had stays when it is newer.
- Its [`create-project-config.ts`](../../nx-astro/src/generators/import/utils/create-project-config.ts) builds the targets for both generators, so a generated project and an imported one cache the same way.

## Invariants and contracts

- The build output goes to `{workspaceRoot}/dist/{projectRoot}`, the cached output of the `build` target. Changing how `outDir` is set breaks caching.
- The generator writes only to the Nx tree; nothing reaches the disk before Nx commits it.
- The project's `package.json` leaves the generator in sync with the root, so the first build does not change it and the second build hits the cache.
- The project's own config must be read before the two files are written: they overwrite it.
- Astro's preset must stay after the root config in `extends`, and `baseUrl` is set only when the root config has one, as in a generated app ([application generator](application-generator.md)). Without a `baseUrl`, TypeScript accepts only alias targets that start with `./` or `../`.

## Failure modes

- Astro packages added to the workspace after the import reach the project's `package.json` only with the next build, which then changes the file once.
- A preset inherited from a config outside the project is not found, because only the project's folder is copied; the project then gets `base`.
