# CI/CD Setup Guide for nx-astro

This guide covers the continuous integration and continuous deployment (CI/CD) setup for the nx-astro plugin repository. It explains how the automation works, how to configure it, and how to troubleshoot common issues.

## Table of Contents

- [Overview](#overview)
- [CI Pipeline](#ci-pipeline)
- [Release Pipeline](#release-pipeline)
- [Site Image Pipeline](#site-image-pipeline)
- [Required Secrets](#required-secrets)
- [Triggering Workflows](#triggering-workflows)
- [Branch Protection](#branch-protection)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)

## Overview

The nx-astro plugin uses GitHub Actions for CI/CD automation with three workflows:

1. **CI Workflow** (`.github/workflows/ci.yml`) - Runs on pushes to `main` and on PRs to `main` or `feat/**`
2. **Release Workflow** (`.github/workflows/release.yml`) - Publishes new versions to npm
3. **Site Image Workflow** (`.github/workflows/site-image.yml`) - Builds the site into a container image and publishes it to GHCR from `main`

Additionally, we use:

- **Dependabot** (`.github/dependabot.yml`) - Automated dependency updates
- **Issue Templates** - Structured bug reports and feature requests
- **PR Template** - Consistent pull request format

## CI Pipeline

### Purpose

The CI pipeline ensures code quality and catches issues before they reach production. It runs automatically on:

- Every push to the `main` branch
- Every pull request targeting `main` or a `feat/**` branch
- Manual triggers via workflow_dispatch

### Pipeline Architecture

The CI workflow follows a modular design with parallel execution where possible:

```
setup (install dependencies)
    ├─── lint (check formatting, run ESLint)
    ├─── test (run unit tests + coverage)
    ├─── build (build the plugin)
    │    ├─── e2e (run end-to-end tests with pnpm on Nx 22, 23 and 24)
    │    └─── e2e-bun (run the Bun end-to-end suite on Nx 24)
    ├─── site (check, build and test the documentation site)
    └─── ci-success (aggregate status check)
```

### Jobs Breakdown

#### 1. Setup & Install Dependencies

**Purpose:** Install and cache dependencies for subsequent jobs

**Actions:**

- Checkout repository with full git history
- Setup pnpm (the version pinned in `package.json`)
- Setup Node.js (22.x)
- Cache pnpm store and node_modules
- Install dependencies with `--frozen-lockfile`

**Cache Strategy:**

- **pnpm store**: Cached using lock file hash
- **node_modules**: Cached per project for faster restoration

#### 2. Lint

**Purpose:** Ensure code quality standards

**Actions:**

- Check formatting of the whole workspace with Prettier
- Run ESLint on all projects
- Use Nx affected commands in PRs for efficiency
- Fail on unformatted files and on lint errors; lint warnings do not fail the job

**Command:**

```bash
# Formatting (always the whole workspace)
pnpm exec nx format:check --all

# On PRs (only affected projects)
pnpm exec nx affected -t lint --base=origin/<PR base branch> --head=HEAD --parallel=3

# On main branch (all projects)
pnpm exec nx run-many -t lint --all --parallel=3
```

#### 3. Test

**Purpose:** Run unit tests and generate coverage reports

**Actions:**

- Run Jest tests with CI configuration
- Generate code coverage reports
- Upload coverage artifacts
- Fail if coverage drops below 80% threshold

**Coverage Threshold:**
The pipeline enforces a minimum code coverage of 80%. This can be adjusted in the workflow by modifying the `COVERAGE_THRESHOLD` environment variable.

**Command:**

```bash
# On PRs (only affected projects)
pnpm exec nx affected -t test --base=origin/<PR base branch> --head=HEAD --parallel=3 --configuration=ci

# On main branch (all projects)
pnpm exec nx run-many -t test --all --parallel=3 --configuration=ci
```

#### 4. Build

**Purpose:** Build the plugin and verify outputs

**Actions:**

- Build the nx-astro plugin using TypeScript compiler
- Verify build outputs exist (package.json, generators.json, executors.json)
- Cache build artifacts for E2E tests

**Output Verification:**

```bash
# Checked files:
- dist/nx-astro/package.json
- dist/nx-astro/generators.json
- dist/nx-astro/executors.json
```

#### 5. E2E Tests

**Purpose:** Test the plugin in a realistic environment

**Actions:**

- Restore build artifacts from build job
- Run end-to-end tests using Jest, once per supported Nx major (22, 23 and 24)
- Test generator and executor functionality

**Dependencies:** Requires both `setup` and `build` jobs to complete first.

The `e2e` target skips `bun.spec`, so these runs need no Bun.

#### 5b. Bun E2E Tests

**Purpose:** Prove the Bun path: a workspace created with `--pm bun`, the packed plugin installed with `bun add -d`, and `init`, `application`, `sync`, `check` and `build` run through `bunx`

**Actions:**

- Install Bun with `oven-sh/setup-bun`, pinned to a commit SHA, and Bun `1.4.5` exactly
- Run `pnpm exec nx e2e-bun nx-astro-e2e` with `NX_E2E_MAJOR: '24'`, the newest Nx major only

**Dependencies:** Requires both `setup` and `build` jobs. `ci-success` requires this job too.

#### 6. Site

**Purpose:** Check the documentation site (`apps/site`)

**Actions:**

- Type check the site
- Build it with this workspace's own plugin and check the output: pages, links, assets and color contrast
- Test it in Chromium, with the browser install cached per Playwright version
- Upload the screenshots of the browser tests

The agent workflow runs the same commands; `workspace-ci-config.spec.ts` checks that `.ai/agentic.config.json` and this job both run the three site commands. The site is not part of a release: `preVersionCommand` builds only `nx-astro`.

**Command:**

```bash
pnpm exec nx check site
pnpm exec nx run site:verify
pnpm exec nx run site:browser-test
```

#### 7. CI Success Check

**Purpose:** Aggregate all job statuses

**Actions:**

- Check results of all previous jobs
- Fail if any job failed
- Used as a single required status check in branch protection

**Benefits:**

- Simplifies branch protection rules
- Only need to require this single job
- Easy to add new jobs without updating branch protection

### Performance Optimizations

#### Caching Strategy

1. **pnpm Store Cache**
   - Key: `${{ runner.os }}-pnpm-store-${{ hashFiles('**/pnpm-lock.yaml') }}`
   - Speeds up dependency installation
   - Shared across all jobs

2. **Node Modules Cache**
   - Key: `${{ runner.os }}-node-modules-${{ hashFiles('**/pnpm-lock.yaml') }}`
   - Cached per project
   - Eliminates repeated installations

3. **Nx Cache**
   - Key: `${{ runner.os }}-nx-cache-{job}-${{ github.sha }}`
   - Stores Nx computation cache
   - Separate cache per job type (lint, test, build, e2e, e2e-bun), and per Nx major for e2e

4. **Build Artifacts Cache**
   - Key: `${{ runner.os }}-build-${{ github.sha }}`
   - Shares build outputs between jobs
   - Used by E2E tests

#### Parallel Execution

- Jobs run in parallel where possible (lint, test, build)
- Within jobs, tasks use `--parallel=3` flag
- Nx affected commands optimize PR builds

#### Concurrency Control

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

This cancels in-progress runs when new commits are pushed, saving CI minutes.

## Release Pipeline

### Purpose

The release workflow (`.github/workflows/release.yml`) publishes a version that a maintainer created locally with Nx Release. Versioning, the changelog, the release commit and the tag all happen locally (see [RELEASING.md](../RELEASING.md)); the workflow verifies, stages and announces.

### Trigger

- **Automatic:** pushing a `v*.*.*` tag (`git push --follow-tags` after `pnpm exec nx release <specifier> --skip-publish`)
- **Manual:** `workflow_dispatch` with an existing `tag` input, to stage that tag again (for example after fixing the npm trusted publisher). It never chooses or bumps a version.

### Pipeline Architecture

```
test (verify release tag, lint, unit tests)
    └── publish (build, stage on npm with provenance)
        └── github-release (create GitHub release from CHANGELOG.md)
```

### Jobs Breakdown

#### 1. Run Tests and Lint

- **Verify release tag:** the tag matches `v<major>.<minor>.<patch>` (optional prerelease suffix), points to a commit with the subject `chore(release): publish <version>`, that commit's `nx-astro/package.json` has the same version, and the commit is on `main`
- Install dependencies, run lint and unit tests (E2E tests run in regular CI, not here)

#### 2. Stage on npm

- Build the plugin and stage `dist/nx-astro` with `npm stage publish --access public --provenance` (prereleases under the `next` dist-tag)
- Authenticate with npm Trusted Publishing (OIDC, no stored token); the trusted publisher allows staging only
- A maintainer approves the staged version on npmjs.com with 2FA, which makes it public

#### 3. Create GitHub Release

- Extract the version's entry from `CHANGELOG.md`
- Create the GitHub release for the tag with that changelog and installation instructions; mark prereleases as pre-release

### Nx Release Configuration

The release process uses Nx's built-in release capabilities configured in `nx.json`:

```json
{
  "release": {
    "version": {
      "preVersionCommand": "pnpm exec nx run-many -t build -p nx-astro",
      "specifierSource": "prompt",
      "currentVersionResolver": "git-tag",
      "fallbackCurrentVersionResolver": "disk",
      "preserveLocalDependencyProtocols": false
    },
    "changelog": {
      "workspaceChangelog": {
        "createRelease": false,
        "file": "CHANGELOG.md",
        "entryWhenNoChanges": false,
        "renderOptions": {
          "authors": true,
          "commitReferences": true,
          "versionTitleDate": true
        }
      },
      "projectChangelogs": false
    },
    "conventionalCommits": {
      "types": {
        "chore": {
          "semverBump": "none",
          "changelog": {
            "title": "🏡 Chore"
          }
        }
      }
    },
    "git": {
      "commit": true,
      "commitMessage": "chore(release): publish {version}",
      "commitArgs": "--no-verify",
      "tag": true,
      "tagMessage": "v{version}",
      "tagArgs": "--force",
      "push": false
    },
    "projects": ["nx-astro"],
    "releaseTag": {
      "pattern": "v{version}"
    }
  }
}
```

**Key Features:**

- **preVersionCommand**: Builds plugin before versioning
- **currentVersionResolver**: Uses git tags as source of truth
- **changelog**: Generates a workspace-level changelog; `createRelease` is `false` because the release workflow creates the GitHub release
- **conventionalCommits**: Shows `chore` commits (including Dependabot's dependency updates) in the changelog
- **git**: Commits and tags releases locally; `push` is `false`, so the maintainer pushes with `git push --follow-tags`

## Site Image Pipeline

### Purpose

The site image workflow (`.github/workflows/site-image.yml`) turns `apps/site` into a container image, `ghcr.io/geekvetica/nx-astro-site`, that the hosting cluster pulls. It is separate from the CI and release workflows, so a site failure cannot block a plugin release. Why GHCR and the run's own token: [DEC-OPS-002](decisions/maintenance/DEC-OPS-002-site-image-on-ghcr.md).

### Trigger

Pushes to `main` and pull requests (any base) when a path that affects the site build changes (see `paths` in the workflow). A manual `workflow_dispatch` run ignores the path filter and always runs; it publishes only when started on `main`.

### Jobs

| Job                  | Permissions                                                 | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build site           | `contents: read`                                            | `pnpm install --frozen-lockfile`, `pnpm exec nx build site`, uploads `dist/apps/site` as an artifact                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Build and test image | `contents: read`                                            | Checks that the artifact's CSP hash snippet holds only the hash line, builds `apps/site/container/Dockerfile` from that artifact with the OCI labels, runs it as the cluster's pod runs it (UID 1000, read-only filesystem, every capability dropped, no privilege escalation) and runs `apps/site/container/smoke-test.sh` against it, checks that the smoke test fails against the stock base image serving the same files, then saves the tested image (`docker save`) as the `site-image` artifact, outputs its image ID and checks that the saved file loads back with that ID (270-S05) |
| Publish image        | `packages: write`, `id-token: write`, `attestations: write` | Only on `main` outside pull requests, in the `ghcr-site` environment: loads the `site-image` artifact, fails unless its image ID is the tested one, and pushes that image with `docker push` as `sha-<7 chars>` and `latest`; the job summary lists the pushed digests. Then it signs a provenance attestation for the pushed digest and stores it on GitHub and in GHCR. It builds nothing and pulls no image                                                                                                                                                                                |

Invariants, checked by `nx-astro/src/workspace-ci-config.spec.ts` (269-S03 to 269-S06, 270-S01 to 270-S05):

- The smoke-test container runs with `--user 1000:1000 --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges`, as the pod in k8s-gitops `nx-astro-site` does (579-S05).

- Only the publish job has write permissions (packages, attestations and the OIDC token that signs the attestation), and it runs no package manager; the Dockerfile only copies files.
- The registry receives the exact image the smoke test ran against: the publish job loads it from the image job's artifact and refuses an image ID other than the tested one. It sets up no Buildx and runs no `docker build`, `pull` or `run`, so the token-holding job pulls no image, not even a BuildKit container, and it checks out no code. Why: [DEC-OPS-005](decisions/maintenance/DEC-OPS-005-publish-the-tested-site-image.md).
- The attestation names the digest that the push reported. The job fails when the two tags were not pushed as one digest, or when the attestation fails. A newer push never cancels a run that started on `main`, so a newer push never leaves a pushed image unattested. A manual cancel, the job's timeout or a lost runner still can; re-run the job then. Why an attestation and not cosign: [DEC-OPS-008](decisions/maintenance/DEC-OPS-008-attest-the-site-image.md).
- No `pull_request_target` or `workflow_run` trigger, so pull requests from forks never get a write token.
- Every action is pinned to a commit SHA and the nginx base image to a digest. Dependabot updates both.

The `Push the tested image` step summary shows the image ID and the pushed digests. With Docker's containerd image store the pushed digest equals the image ID; with the classic store the image ID is the config digest, so the two differ while the image is the same. The `site-image` artifact is kept for one day: re-running only the failed `Publish image` job later than that fails at the download, so re-run the whole workflow instead.

### Verifying the image

Each image that a successful `Publish image` job pushed from `main` has a signed SLSA provenance attestation. Check that this repository's `Site image` workflow on `main` published it (`gh` must be logged in):

```bash
gh attestation verify oci://ghcr.io/geekvetica/nx-astro-site:sha-<7 chars> \
  --repo Geekvetica/nx-astro \
  --signer-workflow Geekvetica/nx-astro/.github/workflows/site-image.yml \
  --source-ref refs/heads/main
```

Add `--bundle-from-oci` to read the attestation from GHCR instead of GitHub. Without `--signer-workflow` and `--source-ref`, an attestation from any workflow and branch of the repository passes. Images pushed before the attestation was added do not verify. The cluster does not run this check ([DEC-OPS-009](decisions/maintenance/DEC-OPS-009-cluster-does-not-verify-the-site-image.md)). Tags can move, so a consumer that enforces the check should resolve the tag once, then verify and run that digest (`oci://ghcr.io/geekvetica/nx-astro-site@sha256:<digest>`).

GHCR also lists the attestation as an extra `sha256-<digest>` tag of the package. It is not an image to run, so a consumer that follows tags must match `sha-<7 chars>` from the start, as the cluster's image updater does.

### Image

`apps/site/container/` holds the image: an `nginxinc/nginx-unprivileged` base (non-root, port 8080), `nginx.conf` and `Dockerfile.dockerignore`, which limits the build context to the config and `dist/apps/site`. nginx serves the site's `404.html` (also for the base image's own `50x.html`), keeps redirects relative because TLS ends at the ingress, caches `/_astro/` (hashed names) as immutable and everything else as `no-cache`, and sets the nosniff, frame, referrer, Content-Security-Policy and Permissions-Policy headers. The CSP's script hashes come from `dist/apps/site/_nginx/csp-script-hashes.conf`, which the site build writes ([Site](technical/site.md#security-headers)). nginx includes that file as config, so the image job first checks that it holds only the hash line.

To test the image locally:

```bash
pnpm exec nx build site
docker build -f apps/site/container/Dockerfile -t nx-astro-site:local .
docker run --rm -d --name site -p 8080:8080 --user 1000:1000 --read-only --tmpfs /tmp \
  --cap-drop ALL --security-opt no-new-privileges nx-astro-site:local
apps/site/container/smoke-test.sh http://127.0.0.1:8080
docker rm -f site
```

### One-time setup

- **Environment:** Settings → Environments → `ghcr-site`, deployment branches limited to `main`. Until then, the job's `if:` is the only guard.
- **Package visibility:** after the first publish, set the `nx-astro-site` package to public, so the cluster pulls it without credentials.

Deployment itself (the cluster's Deployment, Ingress and image updater) lives in the hosting repository, not here.

## Required Secrets

No npm token is required. The release workflow stages releases with npm Trusted Publishing (OIDC), so the only credential is the `GITHUB_TOKEN` that GitHub Actions provides automatically. See [npm Trusted Publishing](maintenance/release-process.md#npm-trusted-publishing) for the one-time setup on npmjs.com.

### GITHUB_TOKEN

**Purpose:** Authenticates with GitHub API for releases

**Configuration:** Automatically provided by GitHub Actions - no setup needed.

**Permissions:** The release workflow is read-only by default (`contents: read`) and widens permissions per job:

- `publish` (Stage on npm): `id-token: write`, for the npm Trusted Publishing OIDC token and provenance
- `github-release` (Create GitHub Release): `contents: write`, to create the GitHub release

It never pushes commits or tags. The site image workflow gives its write permissions to its publish job only (see [Site Image Pipeline](#site-image-pipeline)).

## Triggering Workflows

### CI Workflow

**Automatic Triggers:**

- Push to `main` branch
- Pull request to `main` or a `feat/**` branch

**Manual Trigger:**

1. Go to Actions tab
2. Select "CI" workflow
3. Click "Run workflow"
4. Choose branch
5. Click "Run workflow" button

### Release Workflow

**Automatic:** pushing a release tag. Create it locally and push it with the release commit:

```bash
pnpm exec nx release patch --skip-publish
git push --follow-tags
```

**Manual (re-stage an existing tag):**

```bash
gh workflow run release.yml -f tag=vX.Y.Z
```

The manual run takes only a `tag`; it never bumps a version.

### Local Release Testing

To test the release process locally without publishing:

```bash
# Dry run: shows the next version and the CHANGELOG entry, changes nothing
pnpm exec nx release patch --skip-publish --dry-run
```

The dry run writes no files, so it does not produce a build of the next version. To inspect what the package will contain, build it and list the contents without writing a tarball:

```bash
pnpm exec nx build nx-astro --skip-nx-cache
cd dist/nx-astro
npm pack --dry-run   # lists the files that would be published
```

The packed contents carry the _current_ version from `nx-astro/package.json`, not the next one. The release workflow builds again from the tag, so this check is for your confidence only. To check the actual release build after `nx release`, see step 7 of the [Release Checklist](./RELEASE-CHECKLIST.md#7-check-the-release-build).

## Branch Protection

### Ruleset for `main`

`main` is protected by the `general` ruleset (**Settings → Rules → Rulesets**):

- **Restrict deletions** and **Block force pushes**: on
- **Require a pull request**: 0 approvals, all conversations resolved, all merge methods allowed (agents use merge commits)
- **Require status checks**: `CI Success` from GitHub Actions; branches do not have to be up to date
- **Bypass list**: organization admins, always

The bypass exists for the release push: `git push --follow-tags` sends the version commit straight to `main`. Use it only for that push, never to merge a pull request or to push other commits. The `release-tags` ruleset protects `v*` tags separately.

### Why Only Require "CI Success"?

Instead of requiring individual jobs (lint, test, build, e2e, e2e-bun, site), we require only the aggregate "CI Success" job. This provides:

- **Simplicity**: One rule to maintain
- **Flexibility**: Add new jobs without updating branch protection
- **Clarity**: Single status check indicates overall health

## Troubleshooting

### Common Issues

#### 1. CI Failing on Dependency Installation

**Symptom:** pnpm install fails with lock file mismatch

**Solution:**

```bash
# Locally update lock file
pnpm install

# Commit the updated lock file
git add pnpm-lock.yaml
git commit -m "chore: update pnpm lock file"
```

#### 2. Coverage Threshold Not Met

**Symptom:** Test job fails with "Coverage X% is below threshold 80%"

**Solutions:**

- Add more tests to improve coverage
- Adjust threshold in `.github/workflows/ci.yml` (not recommended)
- Ensure all code paths are tested

#### 3. Build Verification Failed

**Symptom:** "Error: dist/nx-astro/package.json not found"

**Solutions:**

- Verify build configuration in `nx-astro/project.json`
- Check TypeScript compilation succeeds
- Ensure assets are copied correctly

#### 4. E2E Tests Timing Out

**Symptom:** E2E job exceeds 20-minute timeout

**Solutions:**

- Optimize test setup/teardown
- Reduce test scope or parallelize
- Increase timeout in workflow (not recommended)

#### 5. NPM Publish Failed

**Symptom:** npm publish fails with `E404` or `ENEEDAUTH`

**Solutions:**

- Verify the trusted publisher on npmjs.com matches `Geekvetica/nx-astro` and `release.yml`
- Check the "Install npm" step prints npm 11.15.0 or newer
- Ensure the workflow still has `id-token: write` permission

#### 6. GitHub Release Creation Failed

**Symptom:** "Resource not accessible by integration"

**Solutions:**

- Verify `GITHUB_TOKEN` has correct permissions
- Check workflow has `contents: write` permission
- Ensure not running on a fork

#### 7. Cache Restoration Failed

**Symptom:** "Cache restore failed" or "fail-on-cache-miss: true"

**Solutions:**

- This is expected if cache doesn't exist yet
- First run will populate cache
- Subsequent runs will use cache
- Can disable `fail-on-cache-miss` for more flexibility

### Debugging Tips

#### View Detailed Logs

1. Go to Actions tab in GitHub
2. Click on the failed workflow run
3. Click on the failed job
4. Expand the failed step
5. Review detailed output

#### Enable Debug Logging

Add secrets to repository for more verbose output:

- `ACTIONS_STEP_DEBUG`: `true` - Detailed step logging
- `ACTIONS_RUNNER_DEBUG`: `true` - Runner diagnostic logging

#### Test Locally

Run the same commands locally:

```bash
# Install dependencies
pnpm install --frozen-lockfile

# Check formatting
pnpm exec nx format:check --all

# Run lint
pnpm exec nx run-many -t lint --all --parallel=3

# Run tests with coverage
pnpm exec nx run-many -t test --all --parallel=3 --configuration=ci

# Build plugin
pnpm exec nx build nx-astro

# Run E2E tests (pnpm suite)
pnpm exec nx e2e nx-astro-e2e

# Run the Bun E2E suite (needs bun on PATH)
pnpm exec nx e2e-bun nx-astro-e2e
```

#### Check Workflow Syntax

Use GitHub's workflow syntax checker:

```bash
# Install act (GitHub Actions local runner)
brew install act

# Validate workflow syntax
act -l
```

## Best Practices

### For Contributors

1. **Always run tests locally before pushing**

   ```bash
   pnpm exec nx run-many -t lint test build --all
   ```

2. **Use conventional commits**
   - `feat:` - New features
   - `fix:` - Bug fixes
   - `docs:` - Documentation
   - `chore:` - Maintenance
   - `test:` - Test additions/changes

3. **Keep PRs focused**
   - Single purpose per PR
   - Easier to review and test
   - Faster to merge

4. **Respond to CI failures promptly**
   - Don't let PRs stagnate with failing checks
   - Ask for help if blocked

5. **Update tests with code changes**
   - Maintain test coverage
   - Add tests for new features
   - Update tests for bug fixes

### For Maintainers

1. **Review Dependabot PRs regularly**
   - Keep dependencies up to date
   - Review changelogs for breaking changes
   - Test major version updates thoroughly

2. **Release regularly**
   - Don't let changes accumulate
   - Small, frequent releases are easier to debug
   - Communicate breaking changes clearly

3. **Monitor CI performance**
   - Track build times
   - Optimize slow jobs
   - Update caching strategies as needed

4. **Keep documentation current**
   - Update docs with workflow changes
   - Document new CI features
   - Explain troubleshooting steps

5. **Use release notes effectively**
   - Clear descriptions of changes
   - Migration guides for breaking changes
   - Examples of new features

## Advanced Configuration

### Matrix Builds

To test on multiple Node.js versions, add to CI workflow:

```yaml
strategy:
  matrix:
    node-version: [22.x, 24.x]
    os: [ubuntu-latest, windows-latest, macos-latest]
```

### Scheduled Runs

Add scheduled CI runs to catch issues early:

```yaml
on:
  schedule:
    - cron: '0 0 * * 0' # Weekly on Sunday at midnight
```

### Slack Notifications

Add Slack notifications for releases:

```yaml
- name: Notify Slack
  uses: slackapi/slack-github-action@v1
  with:
    payload: |
      {
        "text": "Released v${{ steps.release.outputs.new_version }}"
      }
  env:
    SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

### Code Coverage Upload

Upload coverage to services like Codecov:

```yaml
- name: Upload to Codecov
  uses: codecov/codecov-action@v3
  with:
    files: ./coverage/nx-astro/coverage-final.json
    flags: unittests
```

## Additional Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Nx CI Documentation](https://nx.dev/ci/intro/ci-with-nx)
- [pnpm CI Documentation](https://pnpm.io/continuous-integration)
- [Semantic Versioning](https://semver.org)
- [Conventional Commits](https://www.conventionalcommits.org)

## Support

If you encounter issues with CI/CD:

1. Check this documentation
2. Review [existing issues](https://github.com/geekvetica/nx-astro/issues)
3. Open a new issue with CI logs
4. Ask in [discussions](https://github.com/geekvetica/nx-astro/discussions)
