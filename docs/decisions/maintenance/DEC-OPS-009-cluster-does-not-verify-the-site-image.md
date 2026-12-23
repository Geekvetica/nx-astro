---
status: accepted
date: 2026-12-23
area: site-hosting
covers: ['.github/workflows/site-image.yml']
---

# DEC-OPS-009

**The cluster does not verify the site image's attestation; it serves manual checks**

Supersedes: -

## Context

[DEC-OPS-008](DEC-OPS-008-attest-the-site-image.md) gave the image a provenance attestation and left open who checks it. The cluster follows new `sha-*` tags by itself, so an image pushed to GHCR outside the `Site image` workflow would be deployed. On the day of this decision, the deployed images verified from both GitHub and GHCR, and the cluster had no image policy engine. Alternatives:

- **Refuse** an image that does not verify: the only option that keeps a bad image from running, but it adds an admission controller to operate, on which new pods would depend, for one site.
- **Report** it, with a workflow in the hosting repository that verifies the digest when the tag changes: no new part in the cluster, but it finds a bad image only after it may be live.
- **Do nothing** in the cluster.

## Decision

The owner chose to do nothing for now. The hosting repository neither refuses nor reports an image that does not verify. The site is static, holds no private data and runs in a locked-down pod, so a bad image could do limited harm, which does not justify another component to maintain. The attestation stays, for [manual checks](../../ci-cd-setup.md#verifying-the-image).

## Consequences

- An image pushed outside the workflow would run, and nothing would report it. What protects the site is who can write to this repository or to the GHCR package: the `ghcr-site` environment limits only the publish job to `main`, so a workflow on another branch could request `packages: write` and push a `sha-*` tag.
- Decide again when the cluster gets an image policy engine for another reason, when the site starts to handle private data or logins, or after an image was published outside the workflow.
- A policy added then must require the `Site image` workflow as signer and `refs/heads/main` as source; resolve the tag once, then verify and run that digest; and allow for images without an attestation, from before DEC-OPS-008 or from a failed attestation step. Older attested images keep verifying, so it would not prevent a rollback to one.
