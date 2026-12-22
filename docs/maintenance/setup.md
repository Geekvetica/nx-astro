---
covers: ['package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml', '.npmrc', 'nx.json', 'project.json', 'tsconfig.base.json', 'tsconfig.json', 'eslint.config.mjs', 'jest.config.ts', 'jest.preset.js', '.prettierrc', '.prettierignore', '.husky/**', '.verdaccio/**']
verified: 703224e 2026-12-22
status: current
---

# Setup

What the config files at the repository root decide, and why. For a first checkout, follow [Development setup](development-setup.md).

## How it works

- **Packages:** pnpm, at the version that `packageManager` in [`package.json`](../../package.json) pins. The end-to-end suite installs the same version for its test workspace.
- **Dependencies:** every tool is in the root `package.json`, which is private. Users get only the dependencies in `nx-astro/package.json`.
- **Nx:** [`nx.json`](../../nx.json) holds the cache rules, the plugin's own registration and the release config. Nx Cloud is off (`neverConnectToCloud`).
- **Commit hook:** [`.husky/pre-commit`](../../.husky/pre-commit) formats and lints the staged files, then runs all unit tests.

Checks: `pnpm exec nx format:check --all`, then `lint`, `test` and `build` through `pnpm exec nx run-many`. The site adds `check site`, `site:verify` and `site:browser-test`.

## Invariants and contracts

- `tsconfig.base.json` maps `@geekvetica/nx-astro` to the plugin's source. Nx loads the plugin through it, so a syntax error in the plugin breaks every Nx command here, not only its own build.
- `nx.json` excludes the end-to-end fixtures from the plugin. They contain Astro configs but are not projects.
- The `release` block and [`release.yml`](../../.github/workflows/release.yml) are one contract: the commit message, the tag format and `push: false`. `workspace-release-config.spec.ts` checks it.
- An entry in `overrides` of [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml) covers only the vulnerable or broken range and is temporary. The comments there say when to remove it.

## Operating and changing it

- `nx-astro:test` reads files outside its project, such as workflows and `nx.json`. Each one must be in the target's `inputs` in `nx-astro/project.json`, or Nx returns the cached result of the old file. [`test-setup.ts`](../../nx-astro/test-setup.ts) records what every spec file reads and fails the file with the missing inputs, so add the paths it names. It does not see imports into a module registry that Jest drops (`jest.resetModules()`, `jest.isolateModules()`), or reads in a child process: a spec that starts one checks its own inputs, as `plugin-registry-lint.spec.ts` does.
- Nx packages require each other's exact version: update them together.
- Prettier and ESLint skip `apps/site/public/umami`, because that script must stay byte for byte.
- `nx reset` clears the cache and the project graph when a target or an import is not picked up.
