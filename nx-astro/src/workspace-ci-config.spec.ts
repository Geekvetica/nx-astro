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
 * Guards the Site image workflow of this public repository: only pushes to
 * main publish, with the run's own token, and only from the job that runs no
 * package manager.
 */
describe('site image workflow', () => {
  const siteImage = readWorkflow('site-image.yml');
  const jobs = readBlock(siteImage, 'jobs', 0) ?? '';
  const publish = readBlock(jobs, 'publish', 2) ?? '';

  it('[269-S03] publishes only for main outside pull requests, in the ghcr-site environment', () => {
    expect(publish).toContain(
      "    if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'\n",
    );
    expect(publish).toContain('    environment: ghcr-site\n');
  });

  it('[269-S04] lets only the publish job write packages, with a read-only default token', () => {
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
    expect(others.length).toBeGreaterThan(0);
    for (const name of others) {
      const job = readBlock(jobs, name, 2) ?? '';

      expect(job).not.toMatch(/write|secrets\./);
    }
    expect(publish).not.toMatch(/pnpm|npm|yarn/);
    expect(siteImage).not.toMatch(/pull_request_target|workflow_run/);
  });

  it('[269-S05] publishes ghcr.io/geekvetica/nx-astro-site with sha and latest tags', () => {
    const tags = /^ {10}tags: \|\n((?: {12}.+\n)+)/m
      .exec(publish)?.[1]
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    expect(siteImage).toMatch(
      /^ {2}IMAGE_NAME: ghcr\.io\/geekvetica\/nx-astro-site$/m,
    );
    expect(publish).toContain('          images: ${{ env.IMAGE_NAME }}\n');
    expect(tags).toEqual(['type=sha,format=short', 'type=raw,value=latest']);
    expect(publish).toContain('          push: true\n');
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
