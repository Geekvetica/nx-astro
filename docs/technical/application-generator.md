---
covers: ['nx-astro/src/generators/application/**']
verified: b2968fd 2026-12-22
status: current
---

# Application generator

`nx g @geekvetica/nx-astro:application` creates a new Astro app from a template, or registers an Astro project that already sits in the workspace (`--importExisting`). The [import generator](import-generator.md) copies a project from outside the workspace; it reuses this generator's root tsconfig and alias helpers. The user guide is [generators.md](../generators.md).

## How it works

1. [`normalizeOptions`](../../nx-astro/src/generators/application/utils/normalize-options.ts) checks the name and sets the project root (`apps/<name>` unless `--directory` is given).
2. The generator stops when a project with that name exists.
3. Create mode renders [`files/`](../../nx-astro/src/generators/application/files) into the project root. Its `astro.config.mjs` sets `outDir` to `dist/<projectRoot>` in the workspace, the cached output of the `build` target, and the generator then writes the workspace's `astro` and `@astrojs/*` versions into the project's `package.json` ([Astro dependency sync](astro-dependency-sync.md)), so the first build does not change it and the second build hits the cache. The project's `tsconfig.base.json` extends the root config that [`getRootTsconfigToExtend`](../../nx-astro/src/generators/application/utils/update-root-tsconfig.ts) picks, then `astro/tsconfigs/strict` ([DEC-TECH-003](../decisions/technical/DEC-TECH-003-generated-apps-pass-tsc-build.md)), and its `tsconfig.json` gets the workspace aliases from [`workspace-aliases.ts`](../../nx-astro/src/generators/application/utils/workspace-aliases.ts), rebased to the project directory, plus `@/*`.
4. Import mode only checks that an `astro.config.{mjs,js,ts}` exists ([`validate-project.ts`](../../nx-astro/src/generators/application/utils/validate-project.ts)). It writes no file in the project.
5. Both modes add `project.json` through the import generator's `createProjectConfig`, so created and imported projects get the same targets.
6. When the project has a `tsconfig.json` (always in create mode), the generator calls `updateRootTsconfig`: it creates the root `tsconfig.base.json` when the project config should extend it, creates a solution-style root `tsconfig.json` when there is none, and adds `./<project root>` to its `references`. An imported project without a `tsconfig.json` gets no reference, and no root tsconfig file is created for it. Why the generator doesn't create the missing file instead: [DEC-TECH-001](../decisions/technical/DEC-TECH-001-no-root-reference-without-project-tsconfig.md).
7. `formatFiles` runs unless `--skipFormat`.

## Invariants and contracts

- Changing `outDir` in the template breaks caching: the `build` target caches `{workspaceRoot}/dist/{projectRoot}`.
- Astro packages added to the workspace after generation reach the project's `package.json` only with the next build, which then changes the file once.
- A root `tsconfig.base.json` is never created next to a root `tsconfig.json` that holds the workspace options and does not extend `./tsconfig.base.json`: Nx reads aliases from `tsconfig.base.json` when it exists, so a new empty one would hide them.
- A project `tsconfig.json` with its own `paths` replaces the workspace `paths`, so the aliases are copied when the app is created. Aliases added to the workspace later are not.
- Astro's preset must stay after the root config in `extends`: its module settings have to win over a workspace that uses `nodenext` or `node` resolution, or `tsc -b` fails.
- A created app sets `baseUrl` only when the root config has one. TypeScript resolves `paths` against an inherited `baseUrl`, so without its own the app's `@/*` would point into the workspace root; TypeScript 6 rejects the option (`TS5101`), so `tsc -b` still fails there in such a workspace.
- Every entry in the root `references` must point to a directory with a `tsconfig.json`; TypeScript fails on a reference it cannot read, which breaks the builds of the other apps in the workspace ([#265](https://github.com/Geekvetica/nx-astro/issues/265)).

## Operating and changing it

- Tests live next to each file; [`generator.spec.ts`](../../nx-astro/src/generators/application/generator.spec.ts) covers both modes on an empty Nx tree.
- The schema offers only the `minimal` template. Other values can still arrive programmatically and are rejected.
- A user who adds a `tsconfig.json` to such a project later adds its reference to the root `tsconfig.json` too; the generator does not run again.
