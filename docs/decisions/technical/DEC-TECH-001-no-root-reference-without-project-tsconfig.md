---
status: accepted
date: 2026-12-18
area: application-generator
covers: ['nx-astro/src/generators/application/**']
---

# DEC-TECH-001

**An imported app without a `tsconfig.json` gets no root tsconfig reference, and the generator writes no `tsconfig.json` for it**

Supersedes: -

## Context

`nx g @geekvetica/nx-astro:application <name> --importExisting` added `./<project root>` to the `references` of the root `tsconfig.json` even when the project had no `tsconfig.json`. TypeScript fails on a reference it cannot read, so the builds of the other apps in the workspace broke ([#265](https://github.com/Geekvetica/nx-astro/issues/265)). The issue allowed two fixes: create the missing `tsconfig.json`, or not add the reference.

## Decision

- The generator calls `updateRootTsconfig` only when the project has its own `tsconfig.json`. Without one, it adds no reference and creates no root tsconfig file.
- Import mode keeps writing no file inside the imported project. Creating a `tsconfig.json` there would have meant choosing its options and `extends` for a project the user already configured.
- Create mode always renders a `tsconfig.json`, so it still gets the reference. The import generator calls `updateRootTsconfig` itself, after it writes the project tsconfig, so it is not affected.

## Consequences

- The workspace's TypeScript build keeps working after an import.
- An imported project that gets a `tsconfig.json` later is not added to the root `references` automatically. The user adds it by hand, as [generators.md](../../generators.md) and the site's application generator reference say.
- Reverting this decision means either restoring the unconditional reference, which brings back #265, or writing a `tsconfig.json` into imported projects.
