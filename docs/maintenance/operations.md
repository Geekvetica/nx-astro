---
covers: ['.github/**', '.codecov.yml', 'nx-astro/src/workspace-ci-config.spec.ts', 'nx-astro/src/workspace-release-config.spec.ts']
verified: 93b7e02 2026-12-23
status: current
---

# Operations

The GitHub workflows that check, release and publish, where each one stops, and what to do when one fails. Job by job they are described in [CI/CD setup](../ci-cd-setup.md).

## How it works

| Workflow                                                   | Runs on                                                              | Ends with                                                                                                    |
| ---------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [`ci.yml`](../../.github/workflows/ci.yml)                 | Pull requests to `main` and `feat/**`, pushes to `main`, manual runs | `CI Success`, the only check that the `main` ruleset requires                                                |
| [`release.yml`](../../.github/workflows/release.yml)       | A pushed `v*.*.*` tag, or a manual run for an existing tag           | A version staged on npm and a GitHub release                                                                 |
| [`site-image.yml`](../../.github/workflows/site-image.yml) | Changes to paths that affect the site build, manual runs             | On `main`, the image and its provenance attestation on GHCR; elsewhere, a tested image that is not published |

Dependabot updates npm packages, actions and the site's base image ([`dependabot.yml`](../../.github/dependabot.yml)).

## Invariants and contracts

- A new CI job must be in the `needs` and in the condition of `ci-success`. Otherwise its failure does not block a merge.
- The default token is read-only in every workflow. Write permissions belong to single jobs: `id-token` to the npm job, `contents` to the GitHub release job, `packages`, `id-token` and `attestations` to the image's publish job.
- No registry credential is stored. npm uses trusted publishing, GHCR the run's own token.
- `release.yml` can only stage a version. A maintainer makes it public on npmjs.com with 2FA. It also refuses a tag that is not a release commit on `main`.
- The image that is pushed is the image that was tested, and its digest gets a signed provenance attestation.
- Two specs in `nx-astro/src/` check a part of these rules, with the plugin's unit tests. `workspace-ci-config.spec.ts` checks the current `needs` list, the tokens of `ci.yml` and `site-image.yml`, that the site's script hash snippet is checked before the image is built, that the tested image is pushed and its digest attested, and the agent workflow's `cleanup.generated` list. `workspace-release-config.spec.ts` checks the release commit subject and the tag format. Nothing notices a new job left out of `needs`, or a change to the permissions, the staging or the check for `main` in `release.yml`.

## Why it is built this way

- The site image has its own workflow, so a site failure cannot block a plugin release.
- GHCR, the push of the tested image and its attestation: [DEC-OPS-002](../decisions/maintenance/DEC-OPS-002-site-image-on-ghcr.md), [DEC-OPS-005](../decisions/maintenance/DEC-OPS-005-publish-the-tested-site-image.md) and [DEC-OPS-008](../decisions/maintenance/DEC-OPS-008-attest-the-site-image.md).
- Pull requests lint and unit test only the affected projects; `main` runs all of them.

## Operating and changing it

- **Release:** follow [RELEASING.md](../../RELEASING.md). To stage an existing tag again, run `release.yml` by hand with that tag.
- **Bad release:** [Rollback procedures](release-process.md#rollback-procedures).
- **Publish job of the site image fails:** re-run it within a day. Later, its image artifact is gone, so re-run the whole workflow. When only the attestation failed, the image is already on GHCR and the cluster may run it, but it does not verify until a re-run succeeds. A re-run of the whole workflow builds the image again: it attests the new digest and moves the tags to it, not the digest that is already deployed.
- **Checking who published a site image:** [Verifying the image](../ci-cd-setup.md#verifying-the-image). It is a manual check: the cluster runs an image whether or not it verifies ([DEC-OPS-009](../decisions/maintenance/DEC-OPS-009-cluster-does-not-verify-the-site-image.md)).
- **A CI job misses its `node_modules` cache:** the `setup` job writes it and the others fail without it. Re-run all jobs, not only the failed one.
- Some settings are not in this repository: the `main` and tag rulesets, the `ghcr-site` environment, npm's trusted publisher and the visibility of the GHCR package. [CI/CD setup](../ci-cd-setup.md) and [Release process](release-process.md) describe them.
