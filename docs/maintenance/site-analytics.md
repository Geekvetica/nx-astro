# Site Analytics

The site (`apps/site`) counts visits with a self-hosted Umami instance run by Geekvetica. The public Privacy page is `/docs/privacy/`; keep it in step with this note.

## Where the tracker is configured

- `apps/site/src/analytics.mjs` is the single source: tracker URL, website ID, tracked domain and the tag's attributes.
- `apps/site/astro.config.mjs` renders it into every Starlight page (docs and 404) through `head`.
- `apps/site/src/pages/index.astro` renders it into the landing page, which is outside Starlight.

The tag is `<script defer src="https://stats.geekvetica.cloud/script.js" data-website-id="f9f07bf4-3394-4fd6-b5ef-ad76cacb9b5d" data-domains="nx-astro.geekveti.ca" data-do-not-track="true">`. The website ID is public by design.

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

- `apps/site/tests` (`site:verify`): `[273-S01]` to `[273-S05]` check the built output. `[255-S04]` allows exactly the tracker `src` as an outside asset.
- `apps/site/e2e/fixtures.ts` aborts every request to `stats.geekvetica.cloud`, so no E2E test touches the live instance. `[273-S06]` proves the page works with the tracker blocked.
- After a deploy, open https://nx-astro.geekveti.ca/, click a copy button and check that `https://stats.geekvetica.cloud/api/send` returns 2xx (`[273-S07]`, done by hand).

## Why there is no consent banner

The tracker is cookieless and honours Do Not Track, so the site explains it on the Privacy page instead of asking for consent: see [DEC-PROD-001](../decisions/product/DEC-PROD-001-analytics-without-consent-banner.md). Change the Privacy page with the tracker settings or the events.

## Seeing the statistics

Sign in at https://stats.geekvetica.cloud and open the website of nx-astro. The Umami deployment lives in k8s-gitops (`applications/umami`), not in this repository.

## Content-Security-Policy

Issue #271 adds the CSP headers. They must allow `https://stats.geekvetica.cloud` in `script-src` and `connect-src`; whichever of the two changes merges second keeps the tracker working.
