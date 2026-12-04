# Site Analytics

The site (`apps/site`) counts visits with a self-hosted Umami instance run by Geekvetica. The public Privacy page is `/docs/privacy/`; keep it in step with this note.

## Where the tracker is configured

- `apps/site/src/analytics.mjs` is the single source: tracker path, stats host, website ID, tracked domain and the tag's attributes.
- `apps/site/astro.config.mjs` renders it into every Starlight page (docs and 404) through `head`.
- `apps/site/src/pages/index.astro` renders it into the landing page, which is outside Starlight.

The tag is `<script defer src="/umami/script.js" data-website-id="f9f07bf4-3394-4fd6-b5ef-ad76cacb9b5d" data-host-url="https://stats.geekvetica.cloud" data-domains="nx-astro.geekveti.ca" data-do-not-track="true">`. The website ID is public by design.

## The vendored tracker

The page loads no script from another origin: the tracker is a copy of Umami's own, served by the site. Only the counts (`POST /api/send`) go to the stats host, named by `data-host-url`.

- Files: `apps/site/public/umami/script.js` and `apps/site/public/umami/LICENSE` (Umami's MIT licence). Prettier and ESLint ignore `apps/site/public/umami`, so the bytes never change by formatting.
- Version: Umami 3.4.0, byte-identical to `/app/public/script.js` in `ghcr.io/umami-software/umami@sha256:85909afc45bdcda1917394594a087421fdbb05610fded0fa9f6fb861abb2f367`, which is what the cluster runs.
- SHA-256: `654f12c7548be726eba5b71d5ef8bffc2a41a39a0053e2a49a847869ccd7ac3f`, pinned in `[273-S08]`, so any change to the copy is deliberate.

### Refreshing it when Umami is upgraded

1. Find the new image digest in k8s-gitops (`applications/umami`).
2. Extract the script: `docker create --name umami-tmp <image@digest>`, `docker cp umami-tmp:/app/public/script.js ./image.js` and `docker cp umami-tmp:/app/LICENSE ./LICENSE`, then `docker rm umami-tmp`.
3. Once the new Umami is deployed, compare with the live tracker, bypassing the Cloudflare cache (it keeps `script.js` for up to 24 hours): `curl -s "https://stats.geekvetica.cloud/script.js?v=$(date +%s)" | cmp - image.js`. They must match.
4. Copy both files over `apps/site/public/umami/` without editing or reformatting them.
5. Update the version, digest and SHA-256 here, in `analytics.mjs` if the attributes changed, and the hash in `[273-S08]`.
6. Run `pnpm exec nx run site:verify` and `pnpm exec nx run site:browser-test`.

## Behaviour

- `data-domains="nx-astro.geekveti.ca"`: Umami records only on the production host. Dev, preview, the browser QA server and CI send nothing.
- `data-do-not-track="true"`: a browser that sends Do Not Track is not counted.
- No cookies; Umami keeps a daily-rotating hashed visitor ID and no IP addresses. The daily rotation comes from `SALT_ROTATION=day` on the Umami deployment (k8s-gitops `applications/umami/resources/deployment.yaml`, Geekvetica/k8s-gitops#270); Umami's default is monthly. If that setting goes, the Privacy page and DEC-PROD-001 are wrong.

## Events

Events come from Umami data attributes, with no tracking code of our own. Umami counts a click even when the clipboard is blocked ("tried to copy").

| Event          | Element                                                                                            | Properties                                                           |
| -------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `install-copy` | every copy button on the landing page (`Command.astro`, `CodePanel.astro`)                         | `command`: `install`, `init`, `generate`, `dev` or `import`          |
| `credit-click` | links to https://geekveti.ca (`GeekveticaLink.astro`, and `MaintainerNote.astro` on the help page) | `placement`: `maintainer`, `landing-footer`, `docs-footer` or `help` |

`GeekveticaLink` requires `placement`, so a typo fails `pnpm exec nx check site`.

## Tests

- `apps/site/tests` (`site:verify`): `[273-S01]` to `[273-S05]` and `[273-S08]` check the built output; `[273-S08]` pins the vendored script's hash. `[255-S04]` and `[273-S04]` allow no asset or script from another origin, the tracker included.
- `apps/site/e2e/fixtures.ts` aborts every request to `stats.geekvetica.cloud` as a safety net; `data-domains` already keeps the tracker from sending on the QA host. `[273-S06]` proves the same-origin tracker loads, the copy works and nothing is sent to the stats host. `apps/site/e2e/privacy.spec.ts` follows the Privacy links from the landing and docs footers (`[273-S05]`) and checks the help page credit (`[273-S03]`).
- After a deploy, open https://nx-astro.geekveti.ca/, click a copy button and check that `https://stats.geekvetica.cloud/api/send` returns 2xx (`[273-S07]`, done by hand).

## Why there is no consent banner

The tracker is cookieless and honours Do Not Track, so the site explains it on the Privacy page instead of asking for consent: see [DEC-PROD-001](../decisions/product/DEC-PROD-001-analytics-without-consent-banner.md). Change the Privacy page with the tracker settings or the events.

## Seeing the statistics

Sign in at https://stats.geekvetica.cloud and open the website of nx-astro. The Umami deployment lives in k8s-gitops (`applications/umami`), not in this repository.

## Content-Security-Policy

Issue #271 adds the CSP headers. `script-src` needs only `'self'` for the tracker; `connect-src` must allow `https://stats.geekvetica.cloud` for `/api/send`. Whichever of the two changes merges second keeps the tracker working.
