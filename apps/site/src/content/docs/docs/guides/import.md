---
title: Import a project
description: Bring a standalone Astro project into the workspace, and what to do by hand afterwards.
sidebar:
  order: 2
---

The [import generator](/docs/reference/generators/import/) copies an Astro project into the workspace and adapts the parts that differ in a monorepo. The source is not changed.

```sh
nx g @geekvetica/nx-astro:import --source=../my-astro-blog --name=blog --directory=apps/blog
nx dev blog
```

The source needs an Astro config, a `package.json` and an `astro` dependency.

## What is copied

All files of the source, except:

- dependencies and output: `node_modules`, `dist`, `build`, `out`, `.astro`, `.vercel`, `.netlify` and caches,
- `.git`, editor settings, log files and lock files,
- local environment files: `.env`, `.env.local` and `.env.<mode>.local` of development, test and production. `.env.example` is copied,
- symbolic links, which are skipped.

## What is changed

| File                                  | Change                                                                                                                                                                        |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `astro.config.mjs`                    | `outDir` is set to `dist/<project root>` in the workspace, if the config is written as `defineConfig({ … })` or `export default { … }` and the file does not mention `outDir` |
| `package.json`                        | Replaced by a minimal one with `astro` and every `@astrojs/*` package of the workspace, in the versions of the workspace                                                      |
| `tsconfig.json`, `tsconfig.base.json` | Replaced. The aliases and the Astro preset of the project are kept, and the aliases of the workspace are added                                                                |
| `project.json`                        | Created, with the targets `dev`, `build`, `preview`, `check` and `sync`                                                                                                       |

In the workspace root:

- the dependencies of the project are added to `package.json` and installed, except `workspace:`, `file:` and `link:` ones,
- `tsconfig.json` gets a reference to the project,
- `tsconfig.base.json` gets an alias for the project, such as `@acme/blog` for `apps/blog/src/index.ts`. Choose another one with `--importPath`.

## What to do by hand

1. **Output directory.** Check that `outDir` is in the Astro config. It is not added to `astro.config.ts` or `astro.config.js`, nor to a config in another form, such as `export default config`. Add it there yourself, so that the output lands where Nx caches it:

   ```js title="apps/blog/astro.config.ts"
   import { defineConfig } from 'astro/config';

   export default defineConfig({
     outDir: '../../dist/apps/blog',
   });
   ```

2. **Compiler options.** Only the aliases and the `astro/tsconfigs/*` preset are kept from the old `tsconfig.json`. Add other options again, such as a `"strict": true` you set yourself.
3. **Environment files.** Copy `.env` files yourself.
4. **Scripts.** The scripts of the old `package.json` are gone. Use the Nx targets, or add [targets](https://nx.dev/docs/reference/project-configuration) to `project.json`.

## Check the result

```sh
nx show project blog
nx build blog
```
