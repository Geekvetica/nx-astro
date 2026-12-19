---
covers: ['nx-astro-e2e/**']
verified: dbd1347 2026-12-18
status: current
---

# End-to-end suite

Tests the published package as a user installs it. The long guide is [e2e-testing-guide.md](../e2e-testing-guide.md).

## How it works

1. `nx e2e nx-astro-e2e` builds the plugin (`dependsOn: ^build`), then the jest global setup ([`start-local-registry.ts`](../../tools/scripts/start-local-registry.ts)) copies `dist/nx-astro` to a temporary directory, sets the copy's version to `0.0.0-e2e` and packs it.
2. [`nx-astro.spec.ts`](../../nx-astro-e2e/src/nx-astro.spec.ts) creates a workspace with `create-nx-workspace` of the major in `NX_E2E_MAJOR` (default 24), installs the tarball, and runs the generators and executors in it, one `describe` per feature. The tests depend on each other's order: later ones use the app the earlier ones generated.
3. `e2e-bun` runs [`bun.spec.ts`](../../nx-astro-e2e/src/bun.spec.ts) the same way in a Bun workspace.

## Invariants and contracts

- The suite never changes the repository's files; everything happens in the temporary workspace, which `afterAll` deletes.
- Commands run through [`test-utils.ts`](../../nx-astro-e2e/src/helpers/test-utils.ts), which return the command output for assertions.

## Failure modes

- The `test-app` build cache test pre-warms the build first, because `@astrojs/check` is added to the workspace after that app was generated, so its first build changes the app's `package.json`. The `[266]` tests generate `cache-app` after every package is installed and check that its second build hits the cache with no warm-up.
