---
covers: ['apps/site/**']
verified: 1e9a98e 2026-12-16
status: as-found
---

# Site

`apps/site` is the landing page and the documentation of the plugin, at https://nx-astro.geekveti.ca. It is a static Astro app with Starlight. It ends at `dist/apps/site`: the [site image workflow](../maintenance/operations.md) packages and publishes that directory, and the cluster's config lives in another repository.

## How it works

- **Landing page:** [`src/pages/index.astro`](../../apps/site/src/pages/index.astro), outside Starlight, with its parts in [`src/components/landing/`](../../apps/site/src/components/landing/).
- **Docs:** Markdown in [`src/content/docs/docs/`](../../apps/site/src/content/docs/docs/). The doubled `docs` puts the pages under `/docs/`, because Starlight serves its content directory from the root. The sidebar in [`astro.config.mjs`](../../apps/site/astro.config.mjs) lists the guides, generators and executors by directory, so a new page there appears by itself; any other page needs its own entry.
- **Starlight overrides:** the footer ([`DocsFooter.astro`](../../apps/site/src/components/DocsFooter.astro)) and the header's repository link ([`SocialIcons.astro`](../../apps/site/src/components/SocialIcons.astro)). Compare them with Starlight's own after an upgrade.
- **Look:** [`tokens.css`](../../apps/site/src/styles/tokens.css) holds the design tokens for both themes; the landing page and the docs share it. The tokens and logos are a copied subset of Geekvetica's design system and are not MIT: see the [brand notice](../../apps/site/BRAND-NOTICE.md).
- **Analytics:** [Site analytics](../maintenance/site-analytics.md).

### Supported versions

[`plugin-versions.ts`](../../apps/site/src/plugin-versions.ts) reads the plugin's manifest at build time and exports the version and the Nx and Astro ranges. The landing page uses them directly, the docs footer shows the version, and the compatibility page shows the ranges through [`SupportedRange.astro`](../../apps/site/src/components/SupportedRange.astro). Prose does not follow the manifest: `reference/compatibility.mdx` names the tested Nx majors and `guides/migration.md` the oldest one.

The Nx range is that of `@nx/devkit`, not of `nx`, which the package does not declare: [DEC-OPS-004](../decisions/maintenance/DEC-OPS-004-no-nx-peer-dependency.md).

## Invariants and contracts

- Ranges in the manifest have the form `>=22.0.0 <25.0.0`. `plugin-versions.ts` throws on any other form, so the site build fails instead of showing a wrong range.
- Every generator and executor has exactly one reference page that names all its options, allowed values and deprecations (`tests/reference.test.mjs`).
- Pages load no script, style or font from another origin. Only the analytics counts leave the site (`tests/output.test.mjs`).
- Every internal link and anchor resolves.
- Text contrast is checked from `tokens.css` itself, so a token change can fail `tests/contrast.test.mjs`.

## Why it is built this way

- The product choices (own name, Starlight, themes, credits, hosting) are in the [decision brief](../decision-briefs/nx-astro-site.md).
- `site:verify` mostly reads the built output, because it guards what visitors get. The contrast and QA server tests check source files.

## Operating and changing it

- Commands and their side effects are in [Project structure](../maintenance/project-structure.md#project-site); browser QA has [its own page](../maintenance/browser-qa.md).
- After a change of the code block settings, delete `apps/site/node_modules/.astro`. Cached pages still point at the old stylesheet.
- A change to the plugin's options needs the matching reference page in the same pull request.
