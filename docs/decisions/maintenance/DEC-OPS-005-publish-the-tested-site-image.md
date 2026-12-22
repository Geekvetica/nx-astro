---
status: accepted
date: 2026-12-11
area: site-hosting
covers: ['.github/workflows/site-image.yml']
---

# DEC-OPS-005

**The publish job pushes the smoke-tested site image and builds nothing**

Supersedes: -

## Context

Until #270, the `Site image` workflow smoke tested an image built with `docker build` in its `image` job, and its `publish` job, the only one with `packages: write`, rebuilt the image with Buildx and pushed the rebuild. The registry never received the image that was tested, and `docker/setup-buildx-action` pulled `moby/buildkit` by tag inside the token-holding job. Alternatives: keep the Buildx rebuild and pin the BuildKit image by digest; build with the runner's docker driver in `publish` (still a second build); hand the tested image itself from `image` to `publish`.

## Decision

- `image` labels the image at build, saves the smoke-tested image with `docker save` as a run artifact (kept one day) and outputs its image ID; on every run it also checks that the saved file loads back with that ID.
- `publish` downloads the artifact, loads it, fails unless its image ID is the tested one, and pushes it with `docker push`. It sets up no Buildx, builds no image, pulls no image and checks out no code, so the push needs only `packages: write`. [DEC-OPS-008](DEC-OPS-008-attest-the-site-image.md) adds two permissions for the attestation.

## Consequences

- The pushed image is the tested image, and the token-holding job runs no third-party image.
- The push no longer carries the provenance attestation Buildx attached by default. [DEC-OPS-008](DEC-OPS-008-attest-the-site-image.md) adds an attestation.
- The publish path still runs only on `main`; its load, comparison and push are first observed in the run after the merge.
