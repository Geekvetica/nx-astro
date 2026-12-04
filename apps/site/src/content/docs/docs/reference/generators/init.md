---
title: init
description: Registers the plugin in the workspace and installs Astro.
sidebar:
  order: 1
---

```sh
nx g @geekvetica/nx-astro:init
```

Run it once per workspace, after installing the plugin. It:

- adds `@geekvetica/nx-astro` with the default target names to `plugins` in `nx.json`, unless it is already there,
- adds `astro` to the development dependencies of the root `package.json`, unless it is already there,
- adds the `@astrojs/node` adapter that fits that Astro version, unless it is already there,
- formats the changed files and installs the added packages.

Running it again changes nothing that already exists.

## Options

| Option            | Type    | Default  | Description                                                                                                          |
| ----------------- | ------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| `skipPackageJson` | boolean | `false`  | Registers the plugin only; `package.json` is not changed and nothing is installed.                                   |
| `astroVersion`    | string  | `latest` | Major Astro version to install: `5`, `6`, `7` or `latest`, which is 7. Ignored when the workspace already has Astro. |

## Example

Install Astro 6 instead of the latest major:

```sh
nx g @geekvetica/nx-astro:init --astroVersion=6
```
