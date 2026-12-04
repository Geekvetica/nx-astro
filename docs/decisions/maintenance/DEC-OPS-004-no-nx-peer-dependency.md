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

The Nx plugin registry (nx.dev and `nx list`) lists community plugins that run automated e2e tests, set `repository.url`, have `@nx/devkit` as a `dependency` and do not list `nx` as a dependency or peer dependency ([Nx docs](https://nx.dev/docs/kb/publish-plugin#list-your-nx-plugin)). `@nx/devkit` itself has a peer dependency on `nx`, but its range follows devkit's own version, not this plugin's support: `@nx/devkit` 24.1.0 accepts `nx` `>= 23 <= 25`. The package had `nx: >=22.0.0 <25.0.0` in `peerDependencies`, the same range as `@nx/devkit`, and the site read the supported Nx majors from it.

## Decision

- `nx-astro/package.json` declares no `nx` dependency or peer dependency. `astro` stays a peer dependency.
- The range of `@nx/devkit` in `dependencies` is the supported Nx range. The site reads it in `apps/site/src/plugin-versions.ts`, and the e2e suite runs against each of its majors.
- `nx-astro/src/package-manifest.spec.ts` checks the registry requirements.

## Consequences

- A change of the supported Nx majors changes the `@nx/devkit` and `@nx/js` ranges together; `package-manifest.spec.ts` checks that they are equal.
- The install-time guard for unsupported Nx majors is weaker. A workspace on an Nx major above the supported range, such as Nx 25, resolves `@nx/devkit` 24 and gets no peer warning from this package or from devkit; the removed peer dependency warned there. The compatibility page and `nx-astro/README.md` state the supported majors.
- The package can be submitted to the Nx plugin registry.
