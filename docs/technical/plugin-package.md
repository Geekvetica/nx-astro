---
covers: ['nx-astro/package.json', 'nx-astro/project.json', 'nx-astro/eslint.config.mjs', 'nx-astro/generators.json', 'nx-astro/executors.json', 'nx-astro/tsconfig*.json', 'nx-astro/jest.config.ts', 'nx-astro/src/package-manifest.spec.ts', 'nx-astro/src/plugin-registry-lint.spec.ts', 'nx-astro/test-environment.ts', 'nx-astro/test-setup.ts', 'nx-astro/test-fixtures/**', 'nx-astro/src/workspace-reads.spec.ts']
verified: 703224e 2026-12-22
status: current
---

# Plugin package

What users install as `@geekvetica/nx-astro`: its manifest, what the build puts into it, and the checks on both. The root `package.json` is not published.

## How it works

1. `nx build nx-astro` compiles the source to `dist/nx-astro` and copies the manifest, the licence, the README, `generators.json`, `executors.json`, the schemas and the template files beside it. The list is `assets` in [`project.json`](../../nx-astro/project.json). [`tsconfig.lib.json`](../../nx-astro/tsconfig.lib.json) keeps the specs out.
2. The release workflow stages that directory on npm. It never publishes from `nx-astro/`.
3. Nx finds the generators and executors through the two JSON files that the [manifest](../../nx-astro/package.json) names.

## Invariants and contracts

- `nx` is not declared, as a dependency or a peer. `@nx/devkit` and `@nx/js` have the same range, and that range is the supported Nx range ([DEC-OPS-004](../decisions/maintenance/DEC-OPS-004-no-nx-peer-dependency.md)). [`package-manifest.spec.ts`](../../nx-astro/src/package-manifest.spec.ts) checks this and the repository URL, which the Nx plugin registry requires.
- `astro` is an optional peer dependency. Its range is the supported Astro range.
- Both ranges keep the form `>=22.0.0 <25.0.0`: the site parses them ([Site](site.md#supported-versions)).
- The keywords `withastro` and `tooling` list the package in the Astro integrations library; `astro-integration` must not be added ([DEC-OPS-003](../decisions/maintenance/DEC-OPS-003-astro-catalog-keywords.md)).
- A file that users need must match `assets`, and also `files` in the manifest when it is outside `src/`. Otherwise it works in this repository, where the plugin runs from source, and is missing from the package.
- The ESLint rule `@nx/dependency-checks` fails the lint on an undeclared dependency, except `nx` and `astro`.
- The ESLint rule `@nx/nx-plugin-checks` lints `package.json`, `generators.json` and `executors.json`. It fails the lint when a generator or executor entry has no schema or implementation, or a path that does not resolve to a file. The rule checks entries only in the files it lints, so a registry file left out of its `files` goes unchecked. [`plugin-registry-lint.spec.ts`](../../nx-astro/src/plugin-registry-lint.spec.ts) breaks entries and asserts that the lint fails. The `test` target hashes the root `eslint.config.mjs` and the ESLint packages the spec runs, so a change to them reruns it instead of replaying a cached pass.
- A spec may read a workspace file outside `nx-astro/` only when the `test` target hashes it. [`test-setup.ts`](../../nx-astro/test-setup.ts) runs before every spec file, replaces the `fs` functions that read, and fails the file with the paths that are not in `inputs`. Only exact paths count, not globs or named inputs. [`test-environment.ts`](../../nx-astro/test-environment.ts) moves that check after the spec file's own `afterAll` hooks, so their reads count too. The check also counts what the plugin and its tools read for the spec, so a temporary directory belongs in the system's, not in the workspace. [`workspace-reads.spec.ts`](../../nx-astro/src/workspace-reads.spec.ts) runs a fixture through it, on files that it creates in the ignored `tmp/`.

## Operating and changing it

- A new Nx major changes more than the two `@nx/*` ranges. Search the repository for the newest major so far. The main places are:
  - `ci.yml`: the end-to-end matrix, and the Bun job, which runs the newest major only. `workspace-ci-config.spec.ts` checks that job.
  - `nx-astro-e2e/`: the default major in both specs, and the README.
  - `apps/site/e2e/`: the browser tests assert the Nx range and the majors, so they fail until they are updated.
  - The docs: both READMEs, `CLAUDE.md`, the guides in `docs/` and the site's `compatibility.mdx`. The site's range table, landing page and footer follow the manifest by themselves.
- To see what a release would contain, build the plugin and run `npm pack --dry-run` in `dist/nx-astro`.
- `nx release` writes the version. Do not edit it by hand.
