---
title: nx-astro landing page and documentation site
status: ready-for-planning
owner: repository owner
updated: 2026-12-03
repository: Geekvetica/nx-astro @ a088e26a48845ef3318a50deba0f499de4fe2ad1
---

# nx-astro landing page and documentation site

## Outcome

A developer opening `nx-astro.geekveti.ca` understands what the plugin does, can install it, and finds correct, current documentation for 3.x. The site shows Geekvetica's engineering quality, with discreet credits. Confirmed by the owner on 2026-12-03.

## Evidence

| Observation                                                                                                                        | Source                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| The repository has no site, no GitHub Pages and no homepage URL                                                                    | GitHub repository settings, 2026-12-03                                         |
| About 7,300 npm downloads from 2026-11-03 to 2026-12-02; 5 GitHub stars                                                            | npm downloads API and GitHub, 2026-12-03                                       |
| `docs/` holds 16 top-level Markdown files that mix user and maintainer topics; several date from 2025                              | `docs/`                                                                        |
| The plugin supports Astro 5 to 7 and Nx 22 to 24                                                                                   | `nx-astro/package.json`                                                        |
| Starlight 0.43.2 requires Astro `^7.2.10`                                                                                          | npm registry, 2026-12-03                                                       |
| `geekveti.ca` shows only a "See you soon" placeholder                                                                              | https://geekveti.ca, 2026-12-03                                                |
| `nx-astro.geekveti.ca` answers through Cloudflare with error 525                                                                   | HTTPS request, 2026-12-03                                                      |
| The Geekvetica design system is marked copyrighted, is published to a company registry, and has a dark theme and a light companion | Design system package and specifications, owner's source, inspected 2026-12-03 |
| A new brand glyph is an owner decision                                                                                             | Design system decision records, inspected 2026-12-03                           |

## Hypotheses

| Hypothesis                                                                                | How to verify                                                         | Decisions that depend on it |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------- |
| A site increases adoption. npm downloads include CI and bots, so they do not prove demand | Site analytics after launch, with downloads and stars as weak signals | D1                          |
| Credit clicks are useful while the company site is a placeholder                          | Count credit clicks                                                   | D5, D11                     |
| Starlight can carry the glass look in dark and light themes                               | Early technical check; the static mockup cannot prove it              | D7, D9                      |

## Alternatives

| Alternative                                                                                                | Outcome                                                 |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Do nothing, improve only the READMEs                                                                       | Rejected                                                |
| Company credibility or existing-user support as the sole goal                                              | Rejected for a joint goal with a tie-break (D1)         |
| Full Geekvetica sub-site, or an independent look                                                           | Rejected for D2                                         |
| Publish `docs/` as is                                                                                      | Rejected: it would publish stale and maintainer content |
| Generated reference pages                                                                                  | Not chosen; D3 is a curated rewrite                     |
| GitHub Pages or a separate domain                                                                          | Rejected for D4                                         |
| Unlinked credits, GitHub organisation links, or waiting for the company site                               | Rejected for D5                                         |
| Install the design system from the company registry, publish it, or build the site in a private repository | Rejected for D6                                         |
| Dark only, or both themes everywhere                                                                       | Rejected for D7                                         |
| Working Astro slice, greyscale wireframe or several landing variants as the prototype                      | Rejected for D8                                         |
| Custom-built docs engine                                                                                   | Rejected for D9                                         |
| Smaller docs set, version switcher, or full architecture docs on the site                                  | Rejected for D10                                        |
| No analytics, or page views only                                                                           | Rejected for D12                                        |
| Small PRs to `main`, or one branch without child PRs                                                       | Rejected for D13                                        |

## Non-goals

- Building or changing the Geekvetica company site.
- Documentation for older majors, a version switcher, a blog or translations; the site is in English only.
- Contact forms or sales pages.
- New plugin features. Bugs found by using the plugin for the site get separate issues.

## Decisions

| ID  | Decision                                                                                                                                                                                                                                         | Rationale                                     | Source           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- | ---------------- |
| D1  | Goals are plugin adoption and company credibility; adoption wins the hero and main button, the company comes lower on the page                                                                                                                   | Fits discreet links                           | User, 2026-12-03 |
| D2  | nx-astro has its own name and small mark, in the Geekvetica look                                                                                                                                                                                 | Product first                                 | User, 2026-12-03 |
| D3  | User docs are rewritten in the site app and checked against the code; `docs/` keeps maintainer docs; READMEs link to the site                                                                                                                    | One source per audience                       | User, 2026-12-03 |
| D4  | Geekvetica's own hosting at `nx-astro.geekveti.ca`, docs at `/docs`                                                                                                                                                                              | The domain is a quiet brand link              | User, 2026-12-03 |
| D5  | Credits link to `https://geekveti.ca` from launch, even while it is a placeholder                                                                                                                                                                | The URL never changes                         | User, 2026-12-03 |
| D6  | Copy a small token, font and icon subset, with a notice that brand assets are not MIT; re-sync by hand                                                                                                                                           | Anyone can build the public repository        | User, 2026-12-03 |
| D7  | Dark landing page; dark and light docs                                                                                                                                                                                                           | Signature look plus reading comfort           | User, 2026-12-03 |
| D8  | Throwaway clickable styled mockup first: landing, one guide and one reference page; the owner approves look, message and credit placement before site building                                                                                   | Design changes are cheap in a mockup          | User, 2026-12-03 |
| D9  | One Astro app in this repository: custom landing plus restyled Starlight, built with nx-astro                                                                                                                                                    | Live showcase                                 | User, 2026-12-03 |
| D10 | Launch docs: getting started, import, all generators and executors, configuration, CI and caching, troubleshooting and FAQ, compatibility, examples, migration, and one "How it works" page; internals, e2e, CI and release docs stay in `docs/` | Complete user docs without maintainer content | User, 2026-12-03 |
| D11 | Credits in the site-wide footer, a late landing section, the help page, and the README and npm page                                                                                                                                              | Seen at useful moments                        | User, 2026-12-03 |
| D12 | Self-hosted Umami: page views, install-copy clicks and credit clicks, after a privacy check                                                                                                                                                      | Measures both goals                           | User, 2026-12-03 |
| D13 | Child PRs merge to an epic branch, then one launch PR to `main`; docs fixes on `main` meanwhile are carried over                                                                                                                                 | `main` is unchanged until launch              | User, 2026-12-03 |

## Open questions

| Question                                           | Blocking?                       | Recommendation                                                         |
| -------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------- |
| What is the nx-astro mark?                         | No                              | Propose it in the mockup; the owner decides                            |
| Can Starlight carry the look?                      | No                              | Check it right after mockup approval; return to the owner if it cannot |
| Are Umami and TLS ready for the subdomain?         | No for planning; yes for launch | Check in the hosting work                                              |
| Does the analytics setup need a notice or consent? | No for planning; yes for launch | Do the privacy check before launch                                     |

## Handoff

Next step: `gv-plan-work docs/decision-briefs/nx-astro-site.md`. This brief is not an implementation-ready issue.
