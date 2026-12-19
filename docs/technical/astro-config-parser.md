---
covers: ['nx-astro/src/utils/astro-config-parser.ts', 'nx-astro/src/utils/astro-config-parser.spec.ts']
verified: 4f9db10 2026-12-19
status: current
---

# Astro config parser

[`astro-config-parser.ts`](../../nx-astro/src/utils/astro-config-parser.ts) reads values from an `astro.config.*` file without running it. `parseAstroConfig` is a public export of the package.

## How it works

- It strips comments, finds the object after `export default` or `module.exports =`, unwraps `defineConfig({ … })`, and reads keys with regular expressions. Only literal values are found.
- Most string keys match the first `key:` anywhere in the object body. `outDir`, `compressHTML` and `fetchFile` are read only as top-level keys, so `vite: { build: { outDir } }` is not taken for Astro's `outDir`. A quoted key, `'outDir': …`, counts too. Comments are ignored when looking for these keys, also one the line-based comment stripper kept because its line holds a quoted `//`, such as `site: 'https://example.com', // URL`. For these keys the whole value must be the literal: `'./' + dir` or a template literal with `${…}` is not read as its leading string.
- Users: target inference reads `srcDir` for the project's `sourceRoot` ([`plugin.ts`](../../nx-astro/src/plugin.ts)); the [build executor](build-executor.md) reads `outDir` for where `generatePackageJson` writes.

## Invariants and contracts

- It never throws: a config it cannot read gives `{}`, and a key it cannot read is `undefined`.
- Every scan is linear in the file size; the spec's `linear time on crafted input` tests guard against regular expressions that backtrack.

## Failure modes

- A value computed in code, imported or spread from another object is not found, and callers fall back to their defaults.
