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
      ['lint', 'test', 'build', 'e2e', 'site'],
    );
    expect(success).toContain('"${{ needs.site.result }}" != "success"');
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
