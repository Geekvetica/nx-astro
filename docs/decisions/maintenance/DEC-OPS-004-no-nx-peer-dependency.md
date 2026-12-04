---
status: accepted
date: 2026-12-04
area: package-metadata
covers: ['nx-astro/package.json', 'apps/site/src/plugin-versions.ts']
---

# DEC-OPS-004

**The package does not declare `nx`; the range of `@nx/devkit` is the supported Nx range**

Supersedes: -

## Context

The Nx plugin registry (nx.dev and `nx list`) lists community plugins that run automated e2e tests, set `repository.url`, have `@nx/devkit` as a `dependency` and do not list `nx` as a dependency or peer dependency ([Nx docs](https://nx.dev/docs/kb/publish-plugin#list-your-nx-plugin)). `@nx/devkit` itself has a peer dependency on `nx`, so the consuming workspace still gets a warning for an unsupported Nx. The package had `nx: >=22.0.0 <25.0.0` in `peerDependencies`, the same range as `@nx/devkit`, and the site read the supported Nx majors from it.

## Decision

- `nx-astro/package.json` declares no `nx` dependency or peer dependency. `astro` stays a peer dependency.
- The range of `@nx/devkit` in `dependencies` is the supported Nx range. The site reads it in `apps/site/src/plugin-versions.ts`, and the e2e suite runs against each of its majors.
- `nx-astro/src/package-manifest.spec.ts` checks the registry requirements.

## Consequences

- A change of the supported Nx majors changes the `@nx/devkit` (and `@nx/js`) range; there is no second range to keep in step.
- The package can be submitted to the Nx plugin registry.
