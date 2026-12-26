---
covers: ['nx-astro/src/utils/tsconfig-paths.ts']
verified: 5c18e84 2026-12-26
status: current
---

# Tsconfig reader

[`tsconfig-paths.ts`](../../nx-astro/src/utils/tsconfig-paths.ts) reads what a tsconfig gets through its `extends` chain, without loading TypeScript. It finds the effective `paths` and `baseUrl` for the generators and for the specifier resolver behind the `.astro` dependency detection, and lists the `extends` entries for the [import generator](import-generator.md).

## Invariants and contracts

- File access is injected, because the generators read an Nx tree and the resolver reads the disk. A caller can also narrow `isFile` to keep the walk inside a directory.
- Only relative `extends` entries are followed. Packages such as `astro/tsconfigs/strict` are listed but never opened, so `paths` or a `baseUrl` set in a package are not seen.
- Later entries of an `extends` array win over earlier ones, and the config itself wins over all of them, as in TypeScript.
- The walk stops at a fixed depth, so configs that extend each other do not hang it.
