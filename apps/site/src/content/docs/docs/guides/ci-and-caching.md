---
title: CI and caching
description: What Nx caches for Astro projects, and how to build only what a change affects.
sidebar:
  order: 5
---

## What is cached

| Target                   | Cached | Inputs                                                                                                          | Output                |
| ------------------------ | ------ | --------------------------------------------------------------------------------------------------------------- | --------------------- |
| `build`                  | yes    | Production files of the project and its dependencies, its `package.json`, the installed `astro` version         | `dist/<project root>` |
| `check`                  | yes    | All files of the project, production files of its dependencies, the installed `astro` and `typescript` versions | none                  |
| `test`                   | yes    | All files of the project, production files of its dependencies                                                  | none                  |
| `dev`, `preview`, `sync` | no     |                                                                                                                 |                       |

In a Bun workspace, generated projects use the lock file instead of the installed versions.

Production files are the named input `production` of your `nx.json`. Leave tests out of it, so that changing a test does not build the site again:

```json title="nx.json"
{
  "namedInputs": {
    "default": ["{projectRoot}/**/*", "sharedGlobals"],
    "production": ["default", "!{projectRoot}/**/*.test.ts"],
    "sharedGlobals": []
  }
}
```

Environment variables are not inputs. When a build reads one, [add it](https://nx.dev/docs/reference/inputs) to the `inputs` of its target.

## Build what changed

`check` needs [`@astrojs/check`](/docs/guides/getting-started/#check-the-types) in the workspace root.

```sh
nx affected -t check test build --base=origin/main
```

A project is affected when the change touches it or a project it depends on. Imports in `.astro` files count, see [Share code between apps](/docs/guides/sharing-code/#what-nx-sees).

## GitHub Actions

Pull requests run the affected projects, pushes to `main` run all of them:

```yaml title=".github/workflows/ci.yml"
name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0 # affected compares with the base branch
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - if: github.event_name == 'pull_request'
        run: pnpm exec nx affected -t check test build
        env:
          NX_BASE: origin/${{ github.base_ref }}
      - if: github.event_name == 'push'
        run: pnpm exec nx run-many -t check test build
```

`pnpm/action-setup` reads the pnpm version from `packageManager` in the root `package.json`. `check` runs `sync` first, so `sync` needs no step.

## Commit the synced package.json

The build copies the Astro versions of the root `package.json` into the one of each app when they differ, for example after you add an integration or upgrade Astro. The application and import generators already write the current versions. Commit the change the build makes. If your apps are pnpm, npm or yarn workspace packages, also run the install command once, so that the lock file matches and `--frozen-lockfile` passes in CI.
