---
status: accepted
date: 2026-12-04
area: site-hosting
covers: ['.github/workflows/site-image.yml', 'apps/site/container/**']
---

# DEC-OPS-002

**The site image is published to GHCR with the run's own token**

Supersedes: -

## Context

The site (`apps/site`) runs on Geekvetica's own Kubernetes hosting (brief decision nx-astro-site/D4), which needs a container image. This repository is public. Alternatives: push to the private Geekvetica registry with a robot account stored as a repository secret; push to GHCR as a public package with the workflow's `GITHUB_TOKEN`; build in the hosting repository instead.

## Decision

- Publish `ghcr.io/geekvetica/nx-astro-site` as a public package with the run's `GITHUB_TOKEN` (`packages: write`), which is limited to this repository's packages and expires with the run. No long-lived registry credential is stored in this repository.
- Only the publish job writes packages. It runs no package manager, only on `main` outside pull requests, in the `ghcr-site` environment. Actions are pinned to commit SHAs.
- The image holds only public content, so a public package exposes nothing new, and the cluster pulls it without a secret.

## Consequences

- A stolen private-registry credential cannot be used to replace other Geekvetica images that the cluster deploys automatically.
- The cluster depends on GHCR availability for new rollouts; running pods are unaffected.
- The package visibility and the environment's branch rule are repository settings, set once by the owner, outside version control.
