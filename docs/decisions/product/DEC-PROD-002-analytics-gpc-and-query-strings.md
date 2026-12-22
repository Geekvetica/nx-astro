---
status: accepted
date: 2026-12-22
area: site-analytics
covers: ['apps/site/src/analytics.mjs', 'apps/site/src/content/docs/docs/privacy.md']
---

# DEC-PROD-002

**Site analytics honours Global Privacy Control and records no query strings**

Supersedes: -

## Context

[DEC-PROD-001](DEC-PROD-001-analytics-without-consent-banner.md) honours Do Not Track. Its review left two questions (#277): browsers that send Global Privacy Control (GPC) were counted, and Umami recorded full addresses, query strings included. Alternatives: accept either and say so on the Privacy page; keep only `utm_*` campaign tags, with code of our own.

## Decision

- Send nothing when `navigator.globalPrivacyControl` is on. Umami 3.4.0 has no setting for it, so a guard of our own uses the tracker's `data-before-send` hook; the vendored tracker stays unchanged.
- Remove every query string from the page address and the referrer with the tracker's `data-exclude-search`.
- Decided by the owner on 2026-12-22, while #277 was being implemented.

## Consequences

- Visitors whose browser sends GPC are no longer counted, so the numbers undercount slightly more than before.
- Umami cannot tell campaign links with `utm_*` tags apart. Counting campaigns needs a new decision and a change of the Privacy page.
- An Umami upgrade must keep both tracker attributes working; `[277-AC1]` and `[277-AC2]` check them.
