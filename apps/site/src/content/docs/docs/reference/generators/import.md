---
title: import
description: Copies a standalone Astro project into the workspace and adapts it.
sidebar:
  order: 3
---

```sh
nx g @geekvetica/nx-astro:import --source=../my-astro-blog --name=blog
```

The generator has the alias `@geekvetica/nx-astro:imp`. The source needs an Astro config, a `package.json` and an `astro` dependency; the target directory has to be empty. The source itself is not changed. The [import guide](/docs/guides/import/) lists what is copied, changed and left out.

## TypeScript config

The generator replaces the TypeScript config of the project with two files:

| File                 | Content                                                                        |
| -------------------- | ------------------------------------------------------------------------------ |
| `tsconfig.base.json` | Extends the TypeScript config of the workspace, then the Astro preset          |
| `tsconfig.json`      | The aliases of the project and a copy of the workspace aliases, `@/*` included |

The project keeps the `astro/tsconfigs/*` preset it had, also when it was inherited through a local config, and gets `astro/tsconfigs/base` when it had none. Its other compiler options are dropped.

An imported project passes a plain `tsc -b` in the workspace root when its own code has no type errors. `tsc` does not check the code inside `.astro` files, so use the [check executor](/docs/reference/executors/check/) for that. If the workspace config sets `baseUrl`, the project sets it too, and TypeScript 6 reports the option as deprecated.

## Options

| Option              | Type    | Default | Description                                                                                                                           |
| ------------------- | ------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `source` (required) | string  | none    | Path of the Astro project to import, the first positional argument: absolute or relative to the current directory.                    |
| `name`              | string  | none    | Project name in the workspace. Without it the directory name of the source. Written in kebab case.                                    |
| `directory`         | string  | none    | Target directory, relative to the workspace root. Without it `apps/<name>`.                                                           |
| `tags`              | string  | none    | Comma-separated tags for the project.                                                                                                 |
| `skipFormat`        | boolean | `false` | Does not format the generated files.                                                                                                  |
| `skipInstall`       | boolean | `false` | Does not install the added dependencies afterwards.                                                                                   |
| `importPath`        | string  | none    | Alias for the project in the root `tsconfig.base.json`. Without it `@<workspace>/<name>`; it points at `src/index.ts` of the project. |

## Example

```sh
nx g @geekvetica/nx-astro:import \
  --source=../my-astro-blog \
  --name=blog \
  --directory=apps/blog \
  --tags=type:site
```
