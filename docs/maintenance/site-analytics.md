---
covers: ['apps/site/src/analytics.mjs', 'apps/site/public/umami/**', 'apps/site/src/content/docs/docs/privacy.md']
verified: 703224e 2026-12-22
status: current
---

# Site Analytics

The site (`apps/site`) counts visits with a self-hosted Umami instance run by Geekvetica. The public Privacy page is `/docs/privacy/`; keep it in step with this note.

## Where the tracker is configured

- `apps/site/src/analytics.mjs` is the single source: tracker path, stats host, website ID, tracked domain, the tag's attributes and the Global Privacy Control guard.
- `apps/site/astro.config.mjs` renders the guard and the tag into every Starlight page (docs and 404) through `head`.
- `apps/site/src/pages/index.astro` renders them into the landing page, which is outside Starlight.

The tag is `<script defer src="/umami/script.js" data-website-id="f9f07bf4-3394-4fd6-b5ef-ad76cacb9b5d" data-host-url="https://stats.geekvetica.cloud" data-domains="nx-astro.geekveti.ca" data-do-not-track="true" data-exclude-search="true" data-before-send="analyticsBeforeSend">`. The website ID is public by design.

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
5. Update the version, digest and SHA-256 here, in `analytics.mjs` if the attributes changed, and the hash in `[273-S08]`. Check that the new tracker still knows `data-before-send` and `data-exclude-search`.
6. Run `pnpm exec nx run site:verify` and `pnpm exec nx run site:browser-test`.

## Behaviour

- `data-domains="nx-astro.geekveti.ca"`: Umami records only on the production host. Dev, preview, the browser QA server and CI send nothing.
- `data-do-not-track="true"`: a browser that sends Do Not Track is not counted.
- Global Privacy Control: Umami 3.4.0 has no setting for it. The tracker calls the function named by `data-before-send` before every send and sends nothing when it returns nothing. Our guard, `privacyGuard` in `analytics.mjs`, returns nothing when `navigator.globalPrivacyControl` is on. The tracker still loads. If that function is missing, the tracker sends as usual, so the guard is an inline script placed before the tracker, not a file that could fail to load; the build adds its hash to the CSP.
- `data-exclude-search="true"`: the tracker removes the query string from the page address and the referrer before it sends them. The referrer matters: `/docs/` is a redirect without the tracker, so its query string would arrive as the referrer of the next page. `utm_*` campaign tags are removed too, so Umami cannot tell campaigns apart. Fragments (`#…`) are kept.
- Both choices: [DEC-PROD-002](../decisions/product/DEC-PROD-002-analytics-gpc-and-query-strings.md).
- No cookies; Umami keeps a daily-rotating hashed visitor ID and no IP addresses. The daily rotation comes from `SALT_ROTATION=day` on the Umami deployment (k8s-gitops `applications/umami/resources/deployment.yaml`, Geekvetica/k8s-gitops#270); Umami's default is monthly. If that setting goes, the Privacy page and DEC-PROD-001 are wrong.

## Events

Events come from Umami data attributes, with no tracking code of our own. Umami counts a click even when the clipboard is blocked ("tried to copy").

| Event          | Element                                                                                                                                        | Properties                                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `install-copy` | every copy button on the landing page (`Command.astro`, `CodePanel.astro`)                                                                     | `command`: `install`, `init`, `generate`, `dev` or `import`                                                               |
| `credit-click` | links to https://geekveti.ca (`GeekveticaLink.astro`, and `MaintainerNote.astro` on the help page)                                             | `placement`: `maintainer`, `landing-footer`, `docs-footer` or `help`                                                      |
| `repo-click`   | links to the GitHub repository: the landing header, closing section and footer (`index.astro`), and the docs header icon (`SocialIcons.astro`) | `placement`: `header`, `closing`, `landing-footer` or `docs-header` (the docs icon, also when clicked in the mobile menu) |
| `npm-click`    | the npm link in the landing footer (`index.astro`)                                                                                             | `placement`: `landing-footer`                                                                                             |

`GeekveticaLink` requires `placement`, so a typo fails `pnpm exec nx check site`. The repository and package URLs live in `apps/site/src/links.mjs`.

`SocialIcons.astro` replaces Starlight's component of the same name (`components` in `astro.config.mjs`) to add the event to the repository link. It renders that one link from `links.mjs` rather than from Starlight's config, which user code cannot read with types; a second `social` entry would also have to be added there. It opens that link in a new tab: Umami holds a same-tab link's navigation until the event is sent, so a slow stats host would delay the click. After a Starlight upgrade, compare it with Starlight's own `SocialIcons.astro`.

The events serve the site's two goals: adoption (`install-copy`, `repo-click`, `npm-click`) and Geekvetica's credibility (`credit-click`). The Goals and Funnel reports for them are set up in Umami, not here (see Seeing the statistics).

## Tests

- `apps/site/tests` (`site:verify`): `[273-S01]` to `[273-S05]`, `[273-S08]` and `[278-S01]` to `[278-S03]` check the built output; `[273-S08]` pins the vendored script's hash. `[255-S04]` and `[273-S04]` allow no asset or script from another origin, the tracker included.
- `apps/site/e2e/fixtures.ts` aborts every request to `stats.geekvetica.cloud` as a safety net; `data-domains` already keeps the tracker from sending on the QA host. `[273-S06]` proves the same-origin tracker loads, the copy works and nothing is sent to the stats host. `apps/site/e2e/privacy.spec.ts` follows the Privacy links from the landing and docs footers (`[273-S05]`) and checks the help page credit (`[273-S03]`). `apps/site/e2e/docs.spec.ts` opens the repository from the docs header in a new tab, with GitHub stubbed (`[278-S04]`).
- `apps/site/e2e/analytics.spec.ts` serves the local build as the production host and answers the stats host itself, so the tracker really sends and nothing leaves the machine. `[277-AC1]` proves that Global Privacy Control stops page views and events, and that copying works with it on and off; `[277-AC2]` proves that query strings are removed.
- After a deploy, open https://nx-astro.geekveti.ca/, click a copy button and check that `https://stats.geekvetica.cloud/api/send` returns 2xx and the console shows no Content-Security-Policy violation (`[273-S07]`, done by hand).

## Why there is no consent banner

The tracker is cookieless and honours Do Not Track and Global Privacy Control, so the site explains it on the Privacy page instead of asking for consent: see [DEC-PROD-001](../decisions/product/DEC-PROD-001-analytics-without-consent-banner.md). Change the Privacy page with the tracker settings or the events.

## Seeing the statistics

Sign in at https://stats.geekvetica.cloud and open the website of nx-astro. Events appear under the website's events as soon as they are sent. The goal reports are saved in Umami and made by hand: Goals for `install-copy`, `repo-click`, `npm-click` and `credit-click`, and a Funnel from `/` to `install-copy` to `/docs/guides/getting-started/`. The Umami deployment lives in k8s-gitops (`applications/umami`), not in this repository.

## Content-Security-Policy

The site image sends a CSP (`apps/site/container/nginx.conf`, see [Site](../technical/site.md#security-headers)). `script-src 'self'` covers the vendored tracker. `connect-src` must keep `https://stats.geekvetica.cloud`, or the CSP blocks `/api/send` with no visible error on the page. `[271-S03]` checks that `connect-src` names `STATS_HOST` from `analytics.mjs`, and `[271-S07]` checks that the browser may post there. If the stats host moves, change `analytics.mjs` and `nginx.conf` together.
