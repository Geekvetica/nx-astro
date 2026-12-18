---
status: accepted
date: 2026-12-18
area: site-hosting
covers: ['apps/site/container/nginx.conf', 'apps/site/src/csp-hashes.mjs', 'apps/site/tools/security-headers.mjs']
---

# DEC-OPS-007

**The site's CSP allows inline scripts by hashes taken from each build**

Supersedes: -

## Context

The site image had no Content-Security-Policy (#271, a residual risk of #268). The built site has 14 distinct inline scripts: Starlight's theme, search, sidebar and tabs setup, and two on the landing page. Their bodies change with every Astro or Starlight release. The alternatives were:

- Astro's built-in `security.csp`: measured on Astro 7.4, it leaves 7 of Starlight's `is:inline` scripts on a docs page unhashed, and a `<meta>` policy cannot set `frame-ancestors`.
- A hash list kept by hand in `nginx.conf`: every Astro or Starlight update, Dependabot's included, would need a manual edit.
- `'unsafe-inline'` for scripts: no protection against injected inline scripts.

The browser tests served the build with `astro preview`, which never sent the image's headers.

## Decision

- After each build, an Astro integration (`apps/site/src/csp-hashes.mjs`) hashes every inline script of the built pages and writes `dist/apps/site/_nginx/csp-script-hashes.conf`, which sets `$csp_script_hashes`. `nginx.conf` includes it into `script-src`, and answers 404 for `/_nginx/`. The owner chose this on 2026-12-18.
- `tools/serve.mjs` sends the security headers of `nginx.conf`, with the snippet's hashes, so `site:browser-test` and browser QA run under the real policy. The owner chose this on 2026-12-18.
- `style-src` keeps `'unsafe-inline'`, because Expressive Code and Starlight write hundreds of `style` attributes.

## Consequences

- Upgrades need no CSP edit. A stale or missing snippet fails `site:verify` (`[271-S02]`), stops nginx from starting and stops the preview server.
- The image depends on a file in the build output. A build without the integration cannot be served.
- A new kind of resource needs a policy change in `nginx.conf`. The browser tests show it as a CSP violation.
