---
covers: ['nx-astro/package.json', 'nx-astro/project.json', 'nx-astro/eslint.config.mjs', 'nx-astro/generators.json', 'nx-astro/executors.json', 'nx-astro/src/package-manifest.spec.ts']
verified: 1e9a98e 2026-12-16
status: as-found
---

# Plugin package

What users install as `@geekvetica/nx-astro`: its manifest, what the build puts into it, and the checks on both. The root `package.json` is not published.

## How it works

1. `nx build nx-astro` compiles the source to `dist/nx-astro` and copies the manifest, the licence, the README, `generators.json`, `executors.json`, the schemas and the template files beside it. The list is `assets` in [`project.json`](../../nx-astro/project.json).
2. The release workflow stages that directory on npm. It never publishes from `nx-astro/`.
3. Nx finds the generators and executors through the two JSON files that the [manifest](../../nx-astro/package.json) names.

## Invariants and contracts

- `nx` is not declared, as a dependency or a peer. `@nx/devkit` and `@nx/js` have the same range, and that range is the supported Nx range ([DEC-OPS-004](../decisions/maintenance/DEC-OPS-004-no-nx-peer-dependency.md)). [`package-manifest.spec.ts`](../../nx-astro/src/package-manifest.spec.ts) checks this and the repository URL, which the Nx plugin registry requires.
- `astro` is an optional peer dependency. Its range is the supported Astro range.
- Both ranges keep the form `>=22.0.0 <25.0.0`: the site parses them ([Site](site.md#supported-versions)).
- The keywords `withastro` and `tooling` list the package in the Astro integrations library; `astro-integration` must not be added ([DEC-OPS-003](../decisions/maintenance/DEC-OPS-003-astro-catalog-keywords.md)).
- A file type that the build must ship needs a match in `assets`. Otherwise it works in this repository, where the plugin runs from source, and is missing from the package.
- The ESLint rules `@nx/dependency-checks` and `@nx/nx-plugin-checks` fail the lint on an undeclared dependency or a broken generator or executor entry.

## Operating and changing it

- A new Nx major changes both `@nx/*` ranges, the end-to-end matrix in `ci.yml`, and the majors stated in `nx-astro/README.md`. The site follows by itself.
- To see what a release would contain, build the plugin and run `npm pack --dry-run` in `dist/nx-astro`.
- `nx release` writes the version. Do not edit it by hand.
