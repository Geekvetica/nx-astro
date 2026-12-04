import { execSync } from 'child_process';
import { dirname, join } from 'path';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { fileExists, logStep, readJsonFile } from './helpers/test-utils';

const nxMajor = process.env.NX_E2E_MAJOR || '24';
const packedVersion = '0.0.0-e2e';

/**
 * The Bun journey: a workspace created with `--pm bun`, the packed plugin
 * installed with `bun add -d`, and every Nx command run through `bunx`.
 * `bun run nx` would hand the executors to Node, not to Bun.
 */
describe('nx-astro e2e with Bun', () => {
  let projectDirectory: string;
  const appName = 'web';

  const bunx = (command: string, options: { capture?: boolean } = {}) =>
    execSync(`bunx ${command}`, {
      cwd: projectDirectory,
      env: workspaceEnv(),
      encoding: 'utf-8',
      stdio: options.capture ? 'pipe' : 'inherit',
    });

  beforeAll(() => {
    projectDirectory = createBunWorkspace();

    logStep('Installing @geekvetica/nx-astro from the tarball with bun...');
    const tarballPath = join(
      process.cwd(),
      'dist',
      'nx-astro',
      `geekvetica-nx-astro-${packedVersion}.tgz`,
    );
    execSync(`bun add -d "${tarballPath}"`, {
      cwd: projectDirectory,
      stdio: 'inherit',
      env: workspaceEnv(),
    });
  });

  afterAll(() => {
    if (projectDirectory) {
      logStep('Cleaning up the Bun test project...');
      rmSync(dirname(projectDirectory), { recursive: true, force: true });
    }
  });

  it('[274-S01] installs the packed plugin into a bun workspace and registers it', () => {
    logStep('Verifying the bun workspace and plugin installation...');
    expect(fileExists('bun.lock', projectDirectory)).toBe(true);
    const listing = execSync('bun pm ls', {
      cwd: projectDirectory,
      encoding: 'utf-8',
      env: workspaceEnv(),
    });
    expect(listing).toContain('@geekvetica/nx-astro');
    expect(listing).toContain(packedVersion);

    bunx('nx g @geekvetica/nx-astro:init');

    const nxJson = readJsonFile<{
      plugins?: Array<string | { plugin: string }>;
    }>('nx.json', projectDirectory);
    expect(nxJson.plugins).toContainEqual(
      expect.objectContaining({ plugin: '@geekvetica/nx-astro' }),
    );
    bunx('nx reset');
  });

  it('[274-S02] infers the Astro targets for a generated application', () => {
    logStep('Generating the Astro application...');
    bunx(`nx g @geekvetica/nx-astro:application ${appName} --no-interactive`);

    const project = JSON.parse(
      bunx(`nx show project ${appName} --json`, { capture: true }),
    ) as { targets: Record<string, unknown> };
    expect(Object.keys(project.targets)).toEqual(
      expect.arrayContaining(['build', 'check', 'dev', 'preview', 'sync']),
    );
  });

  it('[274-S03] runs sync and check through bunx astro', () => {
    logStep('Installing @astrojs/check for type checking...');
    // TypeScript is pinned because `astro check` does not support TypeScript 7
    execSync('bun add -d @astrojs/check typescript@~5.9.2', {
      cwd: projectDirectory,
      stdio: 'inherit',
      env: workspaceEnv(),
    });

    for (const target of ['sync', 'check']) {
      logStep(`Running the ${target} executor...`);
      const output = bunx(`nx run ${appName}:${target} --skip-nx-cache`, {
        capture: true,
      });
      expect(output).toContain('Executing: bunx astro');
    }
  });

  it('[274-S04] builds the application and writes its index.html', () => {
    logStep('Running the build executor...');
    bunx(`nx build ${appName} --skip-nx-cache`);

    expect(
      fileExists(`dist/apps/${appName}/index.html`, projectDirectory),
    ).toBe(true);
  });
});

/**
 * create-nx-workspace sets up the latest Nx instead of the requested major
 * when it detects an AI agent, so those variables are cleared.
 */
function workspaceEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.CLAUDECODE;
  delete env.CLAUDE_CODE_ENTRYPOINT;
  delete env.AI_AGENT;
  return env;
}

function createBunWorkspace(): string {
  if (!/^\d+$/.test(nxMajor)) {
    throw new Error(`NX_E2E_MAJOR must be a major version (got "${nxMajor}")`);
  }
  const projectName = 'test-project';
  // A fresh, private (0700) directory with a random name
  const tempDirectory = mkdtempSync(join(tmpdir(), 'nx-astro-e2e-bun-'));
  const projectDirectory = join(tempDirectory, projectName);

  try {
    execSync(
      `npx create-nx-workspace@${nxMajor} ${projectName} --preset apps --nxCloud=skip --no-interactive --skipGit --pm bun`,
      { cwd: tempDirectory, stdio: 'inherit', env: workspaceEnv() },
    );
  } catch (error) {
    rmSync(tempDirectory, { recursive: true, force: true });
    throw error;
  }
  return projectDirectory;
}
