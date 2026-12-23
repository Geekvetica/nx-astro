---
status: accepted
date: 2026-12-22
area: site-hosting
covers: ['.github/workflows/site-image.yml']
---

# DEC-OPS-008

**The published site image gets a GitHub provenance attestation, not a cosign signature**

Supersedes: -

## Context

Since [DEC-OPS-005](DEC-OPS-005-publish-the-tested-site-image.md) the image is pushed with a plain `docker push`, so nothing proves which workflow published it. Alternatives: a keyless cosign signature, which brings another tool into the token-holding job and carries no provenance statement; `actions/attest-build-provenance`, which since version 4 only wraps `actions/attest`; `actions/attest` itself.

## Decision

- After the push, `publish` runs `actions/attest`, pinned to a commit SHA, on the digest that `docker push` reported. The provenance is signed without a stored key, through the run's OIDC token.
- The attestation is stored on GitHub and pushed to GHCR next to the image, so a consumer can read it from either.
- `publish` gains `id-token: write` and `attestations: write`, and stays the only job with write permissions. The action's storage record is off, because it needs a further write permission.

## Consequences

- `gh attestation verify` proves that the `Site image` workflow on `main` published a digest, and from which commit. The provenance describes the publishing run: the image was built in an earlier job of the same run.
- Publishing now depends on Sigstore and GitHub's attestation API. When they fail, the job fails after the push, and the image stays unattested until a re-run.
- Nothing enforces the attestation: the cluster does not verify it ([DEC-OPS-009](DEC-OPS-009-cluster-does-not-verify-the-site-image.md)).
- The attestation is first observed in the run after the merge, as the publish job runs only on `main`.
