---
covers: ['nx-astro-e2e/**']
verified: 5c18e84 2026-12-26
status: current
---

# End-to-end suite

Tests the published package as a user installs it. The long guide is [e2e-testing-guide.md](../e2e-testing-guide.md).

## How it works

1. `nx e2e nx-astro-e2e` builds the plugin (`dependsOn: ^build`), then the jest global setup ([`start-local-registry.ts`](../../tools/scripts/start-local-registry.ts)) copies `dist/nx-astro` to a temporary directory, sets the copy's version to `0.0.0-e2e` and packs it.
2. [`nx-astro.spec.ts`](../../nx-astro-e2e/src/nx-astro.spec.ts) creates a workspace with `create-nx-workspace` of the major in `NX_E2E_MAJOR` (default 24), installs the tarball, and runs the generators and executors in it, one `describe` per feature. The tests depend on each other's order: later ones use the app the earlier ones generated.
3. `e2e-bun` runs [`bun.spec.ts`](../../nx-astro-e2e/src/bun.spec.ts) the same way in a Bun workspace.

## Invariants and contracts

- The suite never changes the repository's tracked files. The global teardown removes the tarball from `dist/nx-astro` and the setup's temporary directory (the package copy and the pinned pnpm). Everything else happens in the temporary workspace, which `afterAll` deletes.
- The pnpm suite runs its Nx commands through [`test-utils.ts`](../../nx-astro-e2e/src/helpers/test-utils.ts); the Bun suite has its own `bunx` wrapper. `runNxCommand` and `runPnpmCommand` throw when the command fails, and return its output only with `silent`; otherwise the output goes to the test log and they return an empty string.

## Failure modes

- The `test-app` build cache test pre-warms the build first, because `@astrojs/check` is added to the workspace after that app was generated, so its first build changes the app's `package.json`. The `[266]` tests generate `cache-app` after every package is installed and check that its second build hits the cache with no warm-up.
- The `[309]` tests import an app without a `tsconfig.json` and build a neighbour app. The build alone would not catch a root reference to the missing file: rolldown 1.4.0 fails on it with `Tsconfig not found`, 1.5.1 ignores it, and a new workspace gets the newest version. `tsc -b` fails on it with both, so keep that check. It also type checks the projects that the suite imported before it, on the pinned TypeScript 5.9. Why there is no such reference: [DEC-TECH-001](../decisions/technical/DEC-TECH-001-no-root-reference-without-project-tsconfig.md).
- The `[318]` tests run a plain `tsc -b` while the generated app is the only root reference, and before the check executor tests pin TypeScript 5.9, so they use the version the new workspace came with. Keep them there: 5.9 accepts options that 6.0 rejects. One of them runs `sync` first, because the errors of #318 were in the types that Astro generates in `.astro`. The `[324]` tests follow them for the same reason and add an imported project to the references; its strict preset is inherited, and one test checks that the import wrote it. That test also expects a strict error, but TypeScript 6 reports it without the preset too.
- Running the suite with `--skip-nx-cache` fails the `[266]` cache test, because the flag also reaches the Nx commands in the temporary workspace.
- Under an AI agent, run the suite with the agent's variables unset (`env -u CLAUDECODE -u AI_AGENT` for Claude Code). Nx detects them: `create-nx-workspace` then ignores `--preset apps` and creates a TypeScript workspace, so the suite tests another setup, and `nx show projects` prints JSON, which fails the affected-projects test.
