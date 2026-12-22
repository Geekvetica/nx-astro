import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Guards when the repository's own CI runs: pushes to main, and pull requests
 * to main or to a feature branch, always with a read-only token.
 */
function readWorkflow(file: string): string {
  return readFileSync(
    join(__dirname, '..', '..', '.github', 'workflows', file),
    'utf-8',
  );
}

const workflow = readWorkflow('ci.yml');

/** The indented lines below `key` at the given indentation, or undefined. */
function readBlock(
  source: string,
  key: string,
  indent: number,
): string | undefined {
  const pad = ' '.repeat(indent);
  return new RegExp(`^${pad}${key}:\\n((?:${pad} +.*\\n|\\n)+)`, 'm').exec(
    source,
  )?.[1];
}

function readBranches(event: string): string[] | undefined {
  const triggers = readBlock(workflow, 'on', 0);
  const block = triggers && readBlock(triggers, event, 2);
  const branches = block && readBlock(block, 'branches', 4);
  return branches
    ?.match(/^ +- .+$/gm)
    ?.map((line) => line.replace(/^ +- /, '').replace(/['"]/g, '').trim());
}

describe('workspace CI configuration', () => {
  it('[249-S01] runs on pull requests to main and feature branches', () => {
    expect(readBranches('pull_request')).toEqual(['main', 'feat/**']);
  });

  it('[249-S02] runs on pushes to main only', () => {
    expect(readBranches('push')).toEqual(['main']);
  });

  it('[249-S03] keeps a read-only token', () => {
    const permissions = readBlock(workflow, 'permissions', 0);

    expect(permissions?.trim()).toBe('contents: read');
  });

  it('passes the base branch name to the shell only through an environment variable', () => {
    const uses = workflow
      .split('\n')
      .filter((line) => line.includes('github.base_ref'));

    expect(uses.length).toBeGreaterThan(0);
    for (const line of uses) {
      expect(line.trim()).toBe('BASE_REF: ${{ github.base_ref }}');
    }
  });

  it('checks formatting with the command from the workflow config', () => {
    const { validation } = JSON.parse(
      readFileSync(
        join(__dirname, '..', '..', '.ai', 'agentic.config.json'),
        'utf-8',
      ),
    ) as { validation: { format: string[] } };
    const jobs = readBlock(workflow, 'jobs', 0);
    const lint = jobs && readBlock(jobs, 'lint', 2);
    const commands = lint
      ?.match(/^ +run: .+$/gm)
      ?.map((line) => line.replace(/^ +run: /, ''));

    expect(validation.format).toHaveLength(1);
    expect(commands).toEqual(expect.arrayContaining(validation.format));
  });

  it('[255-S10] requires the site job for CI Success', () => {
    const jobs = readBlock(workflow, 'jobs', 0);
    const success = jobs && readBlock(jobs, 'ci-success', 2);

    expect(jobs && readBlock(jobs, 'site', 2)).toBeDefined();
    expect(/^ +needs: \[(.+)\]$/m.exec(success ?? '')?.[1].split(', ')).toEqual(
      ['lint', 'test', 'build', 'e2e', 'e2e-bun', 'site'],
    );
    expect(success).toContain('"${{ needs.site.result }}" != "success"');
    expect(success).toContain('"${{ needs.e2e-bun.result }}" != "success"');
  });

  it('[274-S05] runs the Bun suite as its own pinned job on the newest Nx major', () => {
    const jobs = readBlock(workflow, 'jobs', 0);
    const bunJob = jobs && readBlock(jobs, 'e2e-bun', 2);
    const project = JSON.parse(
      readFileSync(
        join(__dirname, '..', '..', 'nx-astro-e2e', 'project.json'),
        'utf-8',
      ),
    ) as { targets: Record<string, { command: string }> };

    expect(bunJob).toContain("NX_E2E_MAJOR: '24'");
    expect(bunJob).toMatch(
      /uses: oven-sh\/setup-bun@[0-9a-f]{40} # v\d+\.\d+\.\d+/,
    );
    expect(bunJob).toContain("bun-version: '1.4.5'");
    expect(bunJob).toContain('run: pnpm exec nx e2e-bun nx-astro-e2e');
    expect(project.targets['e2e'].command).toContain(
      '--testPathIgnorePatterns bun.spec',
    );
    expect(project.targets['e2e-bun'].command).toContain(
      '--testPathPatterns bun.spec',
    );
  });

  it('[255-S12] runs the site checks of the workflow config', () => {
    const { validation } = JSON.parse(
      readFileSync(
        join(__dirname, '..', '..', '.ai', 'agentic.config.json'),
        'utf-8',
      ),
    ) as { validation: { lint: string[]; test: string[] } };
    const jobs = readBlock(workflow, 'jobs', 0);
    const site = jobs && readBlock(jobs, 'site', 2);
    const commands = site
      ?.match(/^ +run: .+$/gm)
      ?.map((line) => line.replace(/^ +run: /, ''));
    const tests = [
      'pnpm exec nx run site:verify',
      'pnpm exec nx run site:browser-test',
    ];

    expect(validation.lint).toContain('pnpm exec nx check site');
    expect(validation.test).toEqual(expect.arrayContaining(tests));
    expect(commands).toEqual(
      expect.arrayContaining(['pnpm exec nx check site', ...tests]),
    );
  });
});

/**
 * Guards the ignored byproducts the agent workflow may delete before it
 * removes a checkout. An entry that breaks the path rule removes nothing.
 */
describe('agent workflow cleanup', () => {
  const { cleanup } = JSON.parse(
    readFileSync(
      join(__dirname, '..', '..', '.ai', 'agentic.config.json'),
      'utf-8',
    ),
  ) as { cleanup: { generated: string[] } };

  it('[282-S01] lists the byproducts of the install, the site build and browser QA', () => {
    expect(cleanup.generated).toEqual(
      expect.arrayContaining([
        '.husky/_/',
        'apps/site/.astro/',
        'apps/site/node_modules/',
        'apps/site/.qa/',
      ]),
    );
  });

  it('[282-S02] lists only named relative paths', () => {
    const rejected = /[*?[]|\.\.|^\/|^:|^\.?\/?$/;

    for (const path of [
      '*',
      'a/?',
      '[a]/',
      '../a',
      '/a',
      ':a',
      '.',
      './',
      '',
    ]) {
      expect(path).toMatch(rejected);
    }
    expect(cleanup.generated.length).toBeGreaterThan(0);
    for (const path of cleanup.generated) {
      expect(path).not.toMatch(rejected);
    }
  });
});

/**
 * Guards the Site image workflow of this public repository: only pushes to
 * main publish, with the run's own token, and only from the job that runs no
 * package manager.
 */
describe('site image workflow', () => {
  const siteImage = readWorkflow('site-image.yml');
  const jobs = readBlock(siteImage, 'jobs', 0) ?? '';
  const image = readBlock(jobs, 'image', 2) ?? '';
  const publish = readBlock(jobs, 'publish', 2) ?? '';

  it('[269-S03] publishes only for main outside pull requests, in the ghcr-site environment', () => {
    expect(publish).toContain(
      "    if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'\n",
    );
    expect(publish).toContain('    environment: ghcr-site\n');
  });

  it('[271-S04] checks the script hash snippet before it goes into the image', () => {
    const check = image.indexOf(
      'run: node apps/site/tools/check-csp-snippet.mjs dist/apps/site/_nginx/csp-script-hashes.conf\n',
    );
    expect(check).toBeGreaterThan(
      image.indexOf('name: ${{ env.SITE_ARTIFACT }}'),
    );
    expect(check).toBeLessThan(image.indexOf('- name: Build the image'));
  });

  it('[269-S04] lets only the publish job write packages and attestations, with a read-only default token', () => {
    const jobNames = [...jobs.matchAll(/^ {2}([\w-]+):$/gm)].map(
      ([, name]) => name,
    );
    const others = jobNames.filter((name) => name !== 'publish');
    const writers = jobNames.filter((name) =>
      /^ +packages: write$/m.test(readBlock(jobs, name, 2) ?? ''),
    );

    expect(readBlock(siteImage, 'permissions', 0)?.trim()).toBe(
      'contents: read',
    );
    expect(writers).toEqual(['publish']);
    expect(readBlock(publish, 'permissions', 4)?.trim().split(/\n */)).toEqual([
      'packages: write',
      'id-token: write',
      'attestations: write',
    ]);
    expect(others.length).toBeGreaterThan(0);
    for (const name of others) {
      const job = readBlock(jobs, name, 2) ?? '';

      expect(job).not.toMatch(/write|secrets\./);
    }
    expect(publish).not.toMatch(/pnpm|npm|yarn/);
    expect(siteImage).not.toMatch(/pull_request_target|workflow_run/);
  });

  it('[269-S05] publishes ghcr.io/geekvetica/nx-astro-site with sha and latest tags', () => {
    const tags = /^ +for tag in (.+); do$/m
      .exec(publish)?.[1]
      .split(' ')
      .filter(Boolean);

    expect(siteImage).toMatch(
      /^ {2}IMAGE_NAME: ghcr\.io\/geekvetica\/nx-astro-site$/m,
    );
    expect(tags).toEqual(['"sha-${GITHUB_SHA::7}"', 'latest']);
    expect(publish).toContain(
      'docker tag nx-astro-site:test "$IMAGE_NAME:$tag"\n',
    );
    expect(publish).toContain('docker push "$IMAGE_NAME:$tag" |');
  });

  it('attests the provenance of the digest that the push reported, on GitHub and on GHCR', () => {
    const push = publish.indexOf('- name: Push the tested image\n');
    const attest = publish.indexOf(
      '- name: Attest the provenance of the pushed image\n',
    );
    const pushStep = publish.slice(push, attest);
    const attestStep = publish.slice(attest);

    expect(push).toBeGreaterThan(-1);
    expect(attest).toBeGreaterThan(push);
    expect(pushStep).toContain('        id: push\n');
    expect(pushStep).toContain('set -o pipefail\n');
    expect(pushStep).toContain('echo "digest=$digest" >> "$GITHUB_OUTPUT"\n');
    expect(attestStep).toMatch(
      /^ {8}uses: actions\/attest@[0-9a-f]{40} # v\d/m,
    );
    expect(readBlock(attestStep, 'with', 8)?.trim().split(/\n */)).toEqual([
      'subject-name: ${{ env.IMAGE_NAME }}',
      'subject-digest: ${{ steps.push.outputs.digest }}',
      'push-to-registry: true',
      'create-storage-record: false',
    ]);
    expect(attestStep).not.toMatch(/^ {8}(?:if|continue-on-error):/m);
  });

  it('cancels superseded runs only outside main, so a pushed image always gets its attestation', () => {
    const concurrency = readBlock(siteImage, 'concurrency', 0);

    expect(concurrency?.trim().split(/\n */)).toEqual([
      'group: ${{ github.workflow }}-${{ github.ref }}',
      "cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}",
    ]);
  });

  it('fails the publish job unless both tags were pushed as one digest', () => {
    const push = publish.indexOf('- name: Push the tested image\n');
    const output = publish.indexOf('echo "digest=$digest"');

    expect(push).toBeGreaterThan(-1);
    expect(output).toBeGreaterThan(push);
    expect(publish.slice(push, output)).toMatch(
      /\| sort -u\)\n(?:.*\n)*? +if ! \[\[ "\$digest" =~ \^sha256:\[0-9a-f\]\{64\}\$ \]\]; then\n(?:.*\n)*? +exit 1\n/,
    );
  });

  it('[270-S01] saves the smoke-tested image and pushes that image from the publish job', () => {
    const smokeTest = image.indexOf('apps/site/container/smoke-test.sh');
    const save = image.indexOf(
      'docker save --output nx-astro-site.tar nx-astro-site:test\n',
    );

    expect(siteImage).toMatch(/^ {2}IMAGE_ARTIFACT: site-image$/m);
    expect(smokeTest).toBeGreaterThan(-1);
    expect(save).toBeGreaterThan(smokeTest);
    expect(image).toMatch(
      /^ {4}outputs:\n {6}image-id: \$\{\{ steps\.save\.outputs\.image-id \}\}$/m,
    );
    expect(image).toContain(
      '          name: ${{ env.IMAGE_ARTIFACT }}\n          path: nx-astro-site.tar\n          retention-days: 1\n',
    );
    expect(publish).toMatch(/^ {4}needs: image$/m);
    expect(publish).toContain('          name: ${{ env.IMAGE_ARTIFACT }}\n');
    expect(publish).toContain('docker load --input nx-astro-site.tar\n');
  });

  it('[270-S02] refuses to push an image other than the tested one', () => {
    const check = publish.indexOf(
      'TESTED_ID: ${{ needs.image.outputs.image-id }}\n',
    );
    const push = publish.indexOf('docker push');

    expect(check).toBeGreaterThan(-1);
    expect(push).toBeGreaterThan(check);
    expect(publish.slice(check, push)).toMatch(
      /if \[ "\$loaded" != "\$TESTED_ID" \]; then\n(?:.*\n)*? +exit 1\n/,
    );
  });

  it('[270-S03] builds, pulls or imports no image and checks out no code in the publish job', () => {
    const buildsOrPulls =
      /setup-buildx-action|build-push-action|uses: docker:\/\/|docker (?:(?:image|container) )?(?:build|buildx|pull|run|create|import)\b|docker compose\b/;

    for (const command of [
      'docker build .',
      'docker image build .',
      'docker pull nginx',
      'docker image pull nginx',
      'docker run nginx',
      'docker container run nginx',
      'docker container create nginx',
      'docker compose up',
      'docker image import rootfs.tar',
      'uses: docker://alpine:3',
    ]) {
      expect(command).toMatch(buildsOrPulls);
    }
    expect(publish).not.toMatch(buildsOrPulls);
    expect(publish).not.toMatch(/^ {4}(?:services|container):/m);
    expect(publish).not.toMatch(/actions\/checkout/);
  });

  it('[270-S05] checks in CI that the saved image loads back as the tested image', () => {
    const save = image.indexOf('docker save --output nx-astro-site.tar');
    const upload = image.indexOf('- name: Upload the tested image');
    const roundTrip = image.slice(save, upload);

    expect(save).toBeGreaterThan(-1);
    expect(upload).toBeGreaterThan(save);
    expect(roundTrip).toContain('[270-S05]');
    expect(roundTrip).toContain(
      'TESTED_ID: ${{ steps.save.outputs.image-id }}\n',
    );
    expect(roundTrip).toMatch(
      /docker image rm nx-astro-site:test\n +docker load --input nx-astro-site\.tar\n/,
    );
    expect(roundTrip).toMatch(
      /if \[ "\$loaded" != "\$TESTED_ID" \]; then\n(?:.*\n)*? +exit 1\n/,
    );
  });

  it('[270-S04] labels the tested image with the OCI metadata', () => {
    const build =
      /^( +)docker build (.+(?:\n\1\S.*)*)$/m.exec(image)?.[2] ?? '';

    for (const label of [
      'org.opencontainers.image.title=nx-astro-site',
      '"org.opencontainers.image.description=Landing page and documentation of nx-astro"',
      'org.opencontainers.image.url=https://nx-astro.geekveti.ca',
      '"org.opencontainers.image.source=$GITHUB_SERVER_URL/$GITHUB_REPOSITORY"',
      '"org.opencontainers.image.revision=$GITHUB_SHA"',
    ]) {
      expect(build).toContain(`--label ${label}`);
    }
  });

  it('[579-S05] smoke tests the image as the cluster runs it: UID 1000, no capabilities, read-only', () => {
    const run = /^ +docker run -d --name site (.+) nx-astro-site:test$/m.exec(
      siteImage,
    )?.[1];
    const flags = ` ${run ?? ''} `;

    for (const flag of [
      '--user 1000:1000',
      '--read-only',
      '--tmpfs /tmp',
      '--cap-drop ALL',
      '--security-opt no-new-privileges',
    ]) {
      expect(flags).toContain(` ${flag} `);
    }
  });

  it('[269-S06] pins every action to a commit SHA', () => {
    const actions = [...siteImage.matchAll(/^ +(?:- )?uses: (.+)$/gm)].map(
      ([, action]) => action,
    );

    expect(actions.length).toBeGreaterThan(0);
    for (const action of actions) {
      expect(action).toMatch(/^[\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d/);
    }
  });

  it('[269-S06] pins the site base image to a digest', () => {
    const dockerfile = readFileSync(
      join(__dirname, '..', '..', 'apps', 'site', 'container', 'Dockerfile'),
      'utf-8',
    );
    const bases = [...dockerfile.matchAll(/^FROM\s+(.+)$/gim)].map(([, base]) =>
      base.trim(),
    );

    expect(bases.length).toBeGreaterThan(0);
    for (const base of bases) {
      expect(base).toMatch(/^[\w./-]+:[\w.-]+@sha256:[0-9a-f]{64}$/);
    }
  });
});

/**
 * Guards the cache of this project's own test target: every workspace file a
 * spec reads outside the project must be an input, or Nx replays the result
 * of the old file.
 */
describe('nx-astro test target', () => {
  const project = JSON.parse(
    readFileSync(join(__dirname, '..', 'project.json'), 'utf-8'),
  ) as { targets: { test: { inputs: unknown[] } } };

  it('lists every workspace file the specs read among its inputs', () => {
    expect(project.targets.test.inputs).toEqual(
      expect.arrayContaining([
        '{workspaceRoot}/nx.json',
        '{workspaceRoot}/package.json',
        '{workspaceRoot}/.ai/agentic.config.json',
        '{workspaceRoot}/.github/dependabot.yml',
        '{workspaceRoot}/.github/workflows/ci.yml',
        '{workspaceRoot}/.github/workflows/release.yml',
        '{workspaceRoot}/.github/workflows/site-image.yml',
        '{workspaceRoot}/apps/site/container/Dockerfile',
        '{workspaceRoot}/nx-astro-e2e/project.json',
        '{workspaceRoot}/eslint.config.mjs',
      ]),
    );
  });
});
