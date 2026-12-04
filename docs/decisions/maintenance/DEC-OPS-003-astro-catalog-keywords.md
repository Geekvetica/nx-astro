---
status: accepted
date: 2026-12-04
area: package-metadata
covers: ['nx-astro/package.json']
---

# DEC-OPS-003

**The package is listed in the Astro integrations library through the `withastro` keyword**

Supersedes: -

## Context

The Astro integrations library (https://astro.build/integrations) is updated weekly from npm. It lists every package that has one of the keywords `astro-integration`, `astro-component` or `withastro`, and puts it into a category by further keywords ([Astro docs](https://docs.astro.build/en/guides/integrations/#integrations-library)). It reads `name`, `description`, `repository` and `homepage` from `package.json`. `astro add` also reads the keywords: with `astro-integration` it treats the package as an integration and adds it to `astro.config`.

## Decision

- `nx-astro/package.json` has the keywords `withastro`, so the library lists the package, and `tooling`, so it is filed under Utilities.
- It does not have `astro-integration` or `astro-component`. nx-astro is an Nx plugin, not an Astro integration or component, and `astro add @geekvetica/nx-astro` must not write it into an Astro config.

## Consequences

- The listing follows each npm release; it changes a week at most after a release that changes the metadata.
- Changes to the listing's name, description or homepage, or an avatar, need an issue in the Astro repository, not a change here.
