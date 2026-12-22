---
title: application
description: Creates an Astro application in the workspace, or registers an Astro project that is already there.
sidebar:
  order: 2
---

```sh
nx g @geekvetica/nx-astro:application my-app
```

The generator has the alias `@geekvetica/nx-astro:app`. It creates a minimal Astro project in `apps/my-app`, or in the directory you choose:

| File                 | Content                                                                     |
| -------------------- | --------------------------------------------------------------------------- |
| `astro.config.mjs`   | Static output, with `outDir` at `dist/apps/my-app` in the workspace root    |
| `project.json`       | The targets `dev`, `build`, `preview`, `check` and `sync`                   |
| `package.json`       | Name, version, `"type": "module"` and the Astro packages of the workspace   |
| `tsconfig.base.json` | Extends the TypeScript config of the workspace and `astro/tsconfigs/strict` |
| `tsconfig.json`      | `@/*` for `src`, plus a copy of the workspace aliases                       |
| `src/`, `public/`    | One page with a layout and a component, and a favicon                       |

It also adds the project to the references of the root `tsconfig.json`, and creates a root `tsconfig.base.json` when the workspace has no TypeScript config to extend.

A new application passes a plain `tsc -b` in the workspace root. `tsc` does not check the code inside `.astro` files, so use the [check executor](/docs/reference/executors/check/) for that. If the workspace config sets `baseUrl`, the application sets it too, and TypeScript 6 reports the option as deprecated.

The name has to start with a letter and contain only letters, numbers and hyphens. It is written in kebab case: `MyApp` becomes `my-app`.

## Options

| Option            | Type    | Default   | Description                                                                                                                                                  |
| ----------------- | ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name` (required) | string  | none      | Application name, the first positional argument.                                                                                                             |
| `directory`       | string  | none      | Directory of the application, relative to the workspace root. Without it `apps/<name>`.                                                                      |
| `tags`            | string  | none      | Comma-separated tags for the project.                                                                                                                        |
| `importExisting`  | boolean | `false`   | Registers a project that is already in the directory instead of creating files.                                                                              |
| `template`        | string  | `minimal` | Starter template. `minimal` is the only one.                                                                                                                 |
| `skipFormat`      | boolean | `false`   | Does not format the generated files.                                                                                                                         |
| `astroVersion`    | string  | `latest`  | Deprecated, has no effect. Accepts `5`, `6`, `7` and `latest`. Choose the Astro version with the [init generator](/docs/reference/generators/init/#options). |

## Examples

Choose the directory and add tags:

```sh
nx g @geekvetica/nx-astro:application handbook --directory=sites/handbook --tags=type:site,scope:docs
```

Register an Astro project that is already in `apps/handbook`:

```sh
nx g @geekvetica/nx-astro:application handbook --importExisting
```

With `--importExisting` the generator adds the directory to the `references` of the root `tsconfig.json` only when the project has its own `tsconfig.json`. If you add that file later, add the reference yourself. Use the [import generator](/docs/reference/generators/import/) for a project outside the workspace.
