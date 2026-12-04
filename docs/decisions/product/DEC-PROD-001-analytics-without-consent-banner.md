---
status: accepted
date: 2026-12-04
area: site-analytics
covers: ['apps/site/src/analytics.mjs', 'apps/site/src/content/docs/docs/privacy.md']
---

# DEC-PROD-001

**The site counts visits without a consent banner**

Supersedes: -

## Context

Brief decision nx-astro-site/D12 chose self-hosted Umami to count page views, copy clicks and credit clicks, after a privacy check. The brief left open whether that needs a notice or consent. Alternatives: a consent banner that loads the tracker only after consent; no analytics; a cookieless tracker with a public notice instead of a banner.

## Decision

- Load the cookieless Umami tracker on every page, served from the site itself, and send the counts to `stats.geekvetica.cloud`, with no consent banner. It sets no cookies, Umami does not store IP addresses and it keeps only a visitor hash that changes every day (`SALT_ROTATION=day` on the Umami deployment in k8s-gitops; Umami's default is monthly).
- Honour Do Not Track (`data-do-not-track`) and count only the production domain (`data-domains`).
- Explain what is counted, and what is not, on the Privacy page (`/docs/privacy/`), linked from every footer.
- Decided by the owner on 2026-12-04 in issue #273 ("Privacy check outcome").

## Consequences

- Visitors are not asked; those who send Do Not Track or block the tracker are not counted, so the numbers are a lower bound.
- Adding cookies, another tracker or personal data, or removing the daily salt rotation, needs a new decision, and probably a consent banner.
- The Privacy page must change whenever the tracker's settings or the counted events change.
