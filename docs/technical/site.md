---
covers: ['apps/site/**']
verified: 5c18e84 2026-12-26
status: current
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
- Every inline script of every built page has its hash in `dist/apps/site/_nginx/csp-script-hashes.conf`, and that file is exactly the one `set` line of those hashes (`tests/csp.test.mjs`). nginx includes it as server config, so the image job runs [`tools/check-csp-snippet.mjs`](../../apps/site/tools/check-csp-snippet.mjs) on the downloaded build and stops before `docker build` when the file holds anything else.
- Each security header in `nginx.conf` is an `add_header <Name> "<value>" always;` directly in the `server` block. nginx drops every inherited header in a block that has its own `add_header`, so `tools/security-headers.mjs`, which reads them from there, refuses one anywhere else.

### Security headers

The image's [`nginx.conf`](../../apps/site/container/nginx.conf) sends nosniff, `X-Frame-Options`, `Referrer-Policy`, a `Content-Security-Policy` and a `Permissions-Policy` on every response.

- **Script hashes:** Starlight and the landing page render inline scripts whose bodies change with every Astro or Starlight release. After each build, the integration in [`src/csp-hashes.mjs`](../../apps/site/src/csp-hashes.mjs) hashes the inline scripts of every built page and writes `_nginx/csp-script-hashes.conf`, which sets `$csp_script_hashes`. `nginx.conf` includes that file into `script-src`. nginx does not start without it and answers 404 for `/_nginx/`. Why: [DEC-OPS-007](../decisions/maintenance/DEC-OPS-007-csp-script-hashes.md).
- **Policy:** `script-src` has `'self'`, the hashes and `'wasm-unsafe-eval'` (Pagefind's WebAssembly), and never `'unsafe-inline'`. `style-src` keeps `'unsafe-inline'`, because Expressive Code and Starlight write `style` attributes. `img-src` and `font-src` allow `data:` (inlined images and the smallest Fontsource subsets). `connect-src` names the stats host ([Site analytics](../maintenance/site-analytics.md#content-security-policy)). `frame-ancestors 'self'` matches `X-Frame-Options`.
- **Permissions-Policy:** turns off camera, microphone, geolocation, payment, USB, sensors, fullscreen and similar features. It leaves `clipboard-write` at its default, because the copy buttons need it. List only features that Chromium knows, or the browser logs errors that fail the browser tests.
- **Browser tests:** [`tools/serve.mjs`](../../apps/site/tools/serve.mjs), behind `site:browser-test` and `site:qa-start`, sends the same headers on every response, the 404 page included and over any same-named header of Astro's own, through [`tools/security-headers.mjs`](../../apps/site/tools/security-headers.mjs), which reads `nginx.conf` and the snippet. It refuses to start when the snippet is missing or holds anything but the hash line, or when an `add_header` is outside the `server` block, has no `always`, has an empty value, repeats a header, is hidden by a missing semicolon, or uses another nginx variable or a backslash escape. It also refuses a second `server` block, `add_header_inherit` and any `include` but the snippet, because it follows none of them. It reads quotes and comments as nginx does. `e2e/csp.spec.ts` fails on any CSP violation on the landing page (install tabs and copy), a docs page (theme toggle, table of contents, code copy, package-manager tabs, mobile menu), search and the 404 page. The container smoke test checks the headers on the image itself.

### Idle callbacks in the browser tests

Starlight mounts its search input, and Expressive Code makes scrolling code blocks focusable, in `requestIdleCallback`. Headless Chromium under load can starve those callbacks for over a minute, so the fixture in [`e2e/fixtures.ts`](../../apps/site/e2e/fixtures.ts) runs them as short timeouts in every test but one file.

[`e2e/real-idle.spec.ts`](../../apps/site/e2e/real-idle.spec.ts) keeps the browser's own callbacks and checks the search and the code blocks on one docs page. Its Playwright project, `real-idle`, starts after all other tests, on one worker, with long timeouts and one retry, so the load of the suite does not make it flaky. Keep tests that do not need the real timing out of that file. Its tests are skipped when any other test fails, because the project depends on them.

## Why it is built this way

- The product choices (own name, Starlight, themes, credits, hosting) are in the [decision brief](../decision-briefs/nx-astro-site.md).
- `site:verify` mostly reads the built output, because it guards what visitors get. The contrast and QA server tests check source files.

## Operating and changing it

- Commands and their side effects are in [Project structure](../maintenance/project-structure.md#project-site); browser QA has [its own page](../maintenance/browser-qa.md).
- After a change of the code block settings, delete `apps/site/node_modules/.astro`. Cached pages still point at the old stylesheet.
- A new resource type or origin (a font host, an embed) needs a matching CSP directive in `nginx.conf` and in `[271-S03]`. `site:browser-test` shows the blocked request.
- A change to the plugin's options needs the matching reference page in the same pull request.
