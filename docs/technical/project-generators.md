---
covers: ['nx-astro/src/generators/application/**', 'nx-astro/src/generators/import/**']
verified: dbd1347 2026-12-18
status: as-found
---

# Application and import generators

The two generators that add an Astro project to a workspace. The user guide is [generators.md](../generators.md).

## How it works

- **`application`** ([`generator.ts`](../../nx-astro/src/generators/application/generator.ts)) renders the [`files`](../../nx-astro/src/generators/application/files/) template: `astro.config.mjs` with `outDir` set to `dist/<projectRoot>` in the workspace, a `package.json` with a name and no dependencies, and the TypeScript config. With `importExisting` it only validates an existing project. Either way it registers the project with explicit targets and adds a reference to the root `tsconfig.json`.
- **`import`** ([`generator.ts`](../../nx-astro/src/generators/import/generator.ts)) copies a project from outside the workspace, sets its `outDir` the same way, writes a `package.json` holding only the source's `astro` and `@astrojs/*` versions ([`create-minimal-package-json.ts`](../../nx-astro/src/generators/import/utils/create-minimal-package-json.ts)), and adds all of the source's dependencies to the root `package.json`.
- Both build the targets with the same [`create-project-config.ts`](../../nx-astro/src/generators/import/utils/create-project-config.ts), so a generated project and an imported one cache the same way.

## Invariants and contracts

- The build output goes to `{workspaceRoot}/dist/{projectRoot}`, the cached output of the `build` target. Changing `outDir` in the templates breaks caching.
- The generators write only to the Nx tree; nothing reaches the disk before Nx commits it.

## Failure modes

- Neither generator writes the workspace's Astro versions into the project's `package.json`, so the first build changes that file through the [Astro dependency sync](astro-dependency-sync.md) and the second build misses the cache (issue #266).
