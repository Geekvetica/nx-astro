import { execSync } from 'child_process';
import { dirname, join } from 'path';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import {
  fileExists,
  logStep,
  readFile,
  readJsonFile,
  runNxCommand,
  runPnpmCommand,
  writeFile,
} from './helpers/test-utils';

const nxMajor = process.env.NX_E2E_MAJOR || '24';

describe('nx-astro e2e', () => {
  let projectDirectory: string;
  const testAppName = 'test-app';
  const testAppDir = `apps/${testAppName}`;

  beforeAll(() => {
    projectDirectory = createTestProject();

    // The plugin has been built and packaged as a tarball in the jest globalSetup
    // Install the plugin directly from the tarball
    logStep('Installing @geekvetica/nx-astro plugin from tarball...');

    // Construct tarball path based on package name and version
    const tarballPath = join(
      process.cwd(),
      'dist',
      'nx-astro',
      'geekvetica-nx-astro-0.0.0-e2e.tgz',
    );

    execSync(`pnpm add -Dw --allow-build=nx "${tarballPath}"`, {
      cwd: projectDirectory,
      stdio: 'inherit',
      env: process.env,
    });
  });

  afterAll(() => {
    if (projectDirectory) {
      // Cleanup the test project and its private temp directory
      logStep('Cleaning up test project...');
      rmSync(dirname(projectDirectory), {
        recursive: true,
        force: true,
      });
    }
  });

  describe('plugin installation', () => {
    it('should be installed', () => {
      logStep('Verifying plugin installation...');
      // npm ls will fail if the package is not installed properly
      execSync('pnpm ls --depth 100 @geekvetica/nx-astro', {
        cwd: projectDirectory,
        stdio: 'inherit',
      });
    });

    it('[186] runs the consumer workspace on the pnpm version this repository pins', () => {
      logStep('Verifying the consumer workspace pnpm version...');
      const rootPackageJson = readJsonFile<{ packageManager: string }>(
        'package.json',
        process.cwd(),
      );
      const version = execSync('pnpm --version', {
        cwd: projectDirectory,
        encoding: 'utf-8',
      }).trim();

      // packageManager may carry a "+sha512..." integrity suffix
      const [pinned] = rootPackageJson.packageManager.split('+');
      expect(`pnpm@${version}`).toBe(pinned);
    });

    it('[169-S03] resolves a single @nx/devkit version matching the Nx host major', () => {
      logStep('Verifying a single @nx/devkit version is installed...');
      const output = execSync('pnpm ls @nx/devkit --depth Infinity --json', {
        cwd: projectDirectory,
        encoding: 'utf-8',
      });

      const versions = collectPackageVersions(JSON.parse(output), '@nx/devkit');

      expect(versions.size).toBe(1);
      expect([...versions][0]).toMatch(new RegExp(`^${nxMajor}\\.`));
    });
  });

  describe('init generator', () => {
    it('should register plugin in nx.json', () => {
      logStep('Running init generator...');
      runNxCommand('g @geekvetica/nx-astro:init', projectDirectory);

      logStep('Verifying nx.json configuration...');
      const nxJson = readJsonFile<{
        plugins?: Array<string | { plugin: string; options?: unknown }>;
      }>('nx.json', projectDirectory);

      expect(nxJson.plugins).toBeDefined();
      expect(nxJson.plugins).toContainEqual(
        expect.objectContaining({
          plugin: '@geekvetica/nx-astro',
        }),
      );

      // Reset Nx cache to allow the plugin to be detected
      logStep('Resetting Nx cache...');
      runNxCommand('reset', projectDirectory);
    });

    it('should install the Astro packages it adds', () => {
      expect(
        fileExists('node_modules/astro/package.json', projectDirectory),
      ).toBe(true);
    });

    it('should add Astro dependencies to package.json', () => {
      logStep('Verifying Astro dependencies...');
      const packageJson = readJsonFile<{
        devDependencies?: Record<string, string>;
      }>('package.json', projectDirectory);

      expect(packageJson.devDependencies).toBeDefined();
      expect(packageJson.devDependencies?.['astro']).toBeDefined();
    });
  });

  describe('application generator', () => {
    it('should create new Astro application', () => {
      logStep('Generating Astro application...');
      runNxCommand(
        `g @geekvetica/nx-astro:app ${testAppName} --directory=${testAppDir} --unitTestRunner=vitest --no-interactive`,
        projectDirectory,
      );

      logStep('Verifying application was created...');
      expect(
        fileExists(`${testAppDir}/astro.config.mjs`, projectDirectory),
      ).toBe(true);

      // Install vitest early so it's detected during task inference
      logStep('Installing vitest for testing...');
      try {
        runPnpmCommand('add -D vitest', projectDirectory, {
          silent: true,
        });
      } catch {
        console.warn('Failed to install vitest');
      }

      // Reset Nx to force project graph rebuild and plugin detection
      logStep('Resetting Nx to detect new project...');
      runNxCommand('reset', projectDirectory);

      // Trigger project graph rebuild by listing projects
      runNxCommand('show projects', projectDirectory, { silent: true });
    });

    it('should generate all required files', () => {
      logStep('Checking required files...');
      const requiredFiles = [
        `${testAppDir}/astro.config.mjs`,
        `${testAppDir}/tsconfig.json`,
        `${testAppDir}/package.json`,
        `${testAppDir}/src/pages/index.astro`,
        `${testAppDir}/src/env.d.ts`,
        `${testAppDir}/public/favicon.svg`,
      ];

      requiredFiles.forEach((file) => {
        expect(fileExists(file, projectDirectory)).toBe(true);
      });
    });

    it('should have valid Astro config', () => {
      logStep('Verifying Astro config...');
      const astroConfig = readFile(
        `${testAppDir}/astro.config.mjs`,
        projectDirectory,
      );

      expect(astroConfig).toContain('defineConfig');
      expect(astroConfig).toContain('export default');
    });

    it('should have valid package.json', () => {
      logStep('Verifying package.json...');
      const packageJson = readJsonFile<{
        name: string;
        type?: string;
      }>(`${testAppDir}/package.json`, projectDirectory);

      expect(packageJson.name).toBe(testAppName);
      expect(packageJson.type).toBe('module');
    });

    it('should have valid TypeScript config', () => {
      logStep('Verifying tsconfig.json...');
      const tsConfig = readJsonFile<{
        extends?: string;
        compilerOptions?: Record<string, unknown>;
      }>(`${testAppDir}/tsconfig.json`, projectDirectory);

      expect(tsConfig.extends).toBeDefined();
      expect(tsConfig.compilerOptions).toBeDefined();
    });
  });

  describe('component generator', () => {
    const componentName = 'Button';

    it('should generate Astro component', () => {
      logStep(`Generating ${componentName} component...`);
      runNxCommand(
        `g @geekvetica/nx-astro:component ${componentName} --project=${testAppName} --no-interactive`,
        projectDirectory,
      );

      logStep('Verifying component was created...');
      expect(
        fileExists(
          `${testAppDir}/src/components/${componentName}.astro`,
          projectDirectory,
        ),
      ).toBe(true);
    });

    it('should have valid component content', () => {
      logStep('Verifying component content...');
      const componentContent = readFile(
        `${testAppDir}/src/components/${componentName}.astro`,
        projectDirectory,
      );

      expect(componentContent).toContain('---');
      expect(componentContent).toBeTruthy();
    });
  });

  describe('task inference', () => {
    it('should detect Astro project configuration', () => {
      logStep('Checking project graph...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig).toBeDefined();
      expect(projectConfig.name).toBe(testAppName);
    });

    it('should infer build target', () => {
      logStep('Verifying build target...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets).toBeDefined();
      expect(projectConfig.targets.build).toBeDefined();
      expect(projectConfig.targets.build.executor).toBe(
        '@geekvetica/nx-astro:build',
      );
    });

    it('should infer dev target', () => {
      logStep('Verifying dev target...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets.dev).toBeDefined();
      expect(projectConfig.targets.dev.executor).toBe(
        '@geekvetica/nx-astro:dev',
      );
    });

    it('should infer check target', () => {
      logStep('Verifying check target...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets.check).toBeDefined();
      expect(projectConfig.targets.check.executor).toBe(
        '@geekvetica/nx-astro:check',
      );
    });

    it('should infer sync target', () => {
      logStep('Verifying sync target...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets.sync).toBeDefined();
      expect(projectConfig.targets.sync.executor).toBe(
        '@geekvetica/nx-astro:sync',
      );
    });

    it('should infer preview target', () => {
      logStep('Verifying preview target...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets.preview).toBeDefined();
      expect(projectConfig.targets.preview.executor).toBe(
        '@geekvetica/nx-astro:preview',
      );
    });

    it('should infer test target', () => {
      logStep('Verifying test target...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets.test).toBeDefined();
      expect(projectConfig.targets.test.executor).toBe(
        '@geekvetica/nx-astro:test',
      );
    });
  });

  describe('sync executor', () => {
    it.skip('should run astro sync command', () => {
      // Skipping explicit sync test as sync is tested implicitly through check executor
      // (check depends on sync, so when check runs successfully, sync has also run successfully)
      logStep('Running sync executor...');
      expect(() => {
        runNxCommand(`run ${testAppName}:sync`, projectDirectory);
      }).not.toThrow();
    });
  });

  // Before the check executor tests, which replace the TypeScript version that
  // create-nx-workspace installed: 6.0 rejects options that 5.9 accepts.
  describe('[318] plain tsc -b in the workspace', () => {
    it('[318] passes for a new application', () => {
      logStep('Type checking the workspace with tsc -b...');
      expect(() => {
        runPnpmCommand('exec tsc -b', projectDirectory);
      }).not.toThrow();
    });

    it('[318] passes with the types that Astro generates', () => {
      logStep('Generating the Astro types...');
      runNxCommand(`run ${testAppName}:sync`, projectDirectory);
      expect(
        fileExists(`${testAppDir}/.astro/content.d.ts`, projectDirectory),
      ).toBe(true);

      logStep('Type checking the generated types with tsc -b...');
      expect(() => {
        runPnpmCommand('exec tsc -b', projectDirectory);
      }).not.toThrow();
    });

    it('[318] reports a type error in the application', () => {
      const brokenFile = `${testAppDir}/src/broken.ts`;
      writeFile(
        brokenFile,
        `export const count: number = 'one';\n`,
        projectDirectory,
      );

      try {
        logStep('Type checking a type error with tsc -b...');
        expect(() => {
          runPnpmCommand('exec tsc -b', projectDirectory, { silent: true });
        }).toThrow();
      } finally {
        rmSync(join(projectDirectory, brokenFile));
      }
    });
  });

  // Also before the TypeScript version is replaced, and after [318], which
  // checks a workspace that has only the generated application.
  describe('[324] plain tsc -b with an imported project', () => {
    const projectName = 'imported-strict';
    const projectDir = `apps/${projectName}`;

    beforeAll(() => {
      logStep('Creating an Astro project outside the workspace...');
      const source = join(dirname(projectDirectory), 'strict-source');
      const { devDependencies } = readJsonFile<{
        devDependencies: Record<string, string>;
      }>('package.json', projectDirectory);
      mkdirSync(join(source, 'src/pages'), { recursive: true });
      const files: Record<string, string> = {
        'package.json': JSON.stringify({
          name: 'strict-source',
          type: 'module',
          dependencies: { astro: devDependencies['astro'] },
        }),
        'astro.config.mjs': `import { defineConfig } from 'astro/config';

export default defineConfig({});
`,
        // The preset is inherited, so the import has to follow the chain
        'tsconfig.json': JSON.stringify({ extends: './tsconfig.base.json' }),
        'tsconfig.base.json': JSON.stringify({
          extends: 'astro/tsconfigs/strict',
          compilerOptions: { paths: { '~/*': ['./src/*'] } },
        }),
        'src/env.d.ts': `/// <reference types="astro/client" />\n`,
        'src/greeting.ts': `export const greeting = 'Hello';\n`,
        'src/pages/greeting.json.ts': `import type { APIRoute } from 'astro';
import { greeting } from '~/greeting';

export const GET: APIRoute = () => Response.json({ greeting });
`,
      };
      for (const [file, content] of Object.entries(files)) {
        writeFile(file, content, source);
      }

      logStep('Importing it...');
      runNxCommand(
        `g @geekvetica/nx-astro:import --source="${source}" --name=${projectName} --directory=${projectDir} --no-interactive`,
        projectDirectory,
      );
      runNxCommand('reset', projectDirectory);
    });

    it('[324] passes with the imported project in the root references', () => {
      const { references } = readJsonFile<{ references: { path: string }[] }>(
        'tsconfig.json',
        projectDirectory,
      );
      expect(references).toContainEqual({ path: `./${projectDir}` });

      logStep('Type checking the workspace with tsc -b...');
      expect(() => {
        runPnpmCommand('exec tsc -b', projectDirectory);
      }).not.toThrow();
    });

    it('[324] passes with the types that Astro generates', () => {
      logStep('Generating the Astro types...');
      runNxCommand(`run ${projectName}:sync`, projectDirectory);
      expect(
        fileExists(`${projectDir}/.astro/content.d.ts`, projectDirectory),
      ).toBe(true);

      logStep('Type checking the generated types with tsc -b...');
      expect(() => {
        runPnpmCommand('exec tsc -b', projectDirectory);
      }).not.toThrow();
    });

    it('[324] still checks with the strict preset the project had', () => {
      // TypeScript 6 is strict by default, so the error below proves the
      // preset only on 5.9
      const { extends: parents } = readJsonFile<{ extends: string[] }>(
        `${projectDir}/tsconfig.base.json`,
        projectDirectory,
      );
      expect(parents).toEqual([expect.any(String), 'astro/tsconfigs/strict']);

      const looseFile = `${projectDir}/src/loose.ts`;
      writeFile(
        looseFile,
        `export const length = (text) => text.length;\n`,
        projectDirectory,
      );

      try {
        logStep('Type checking an implicit any with tsc -b...');
        expect(tscBuildErrors(projectDirectory)).toContain('TS7006');
      } finally {
        rmSync(join(projectDirectory, looseFile));
      }
    });
  });

  describe('check executor', () => {
    beforeAll(() => {
      // Install @astrojs/check as a prerequisite.
      // TypeScript is pinned because `astro check` does not support TypeScript 7.
      // @emnapi/runtime is pinned because pnpm otherwise fills the undeclared peer
      // of @astrojs/astro2tsx with a 2.0 beta that crashes against its @emnapi/core 1.x.
      logStep('Installing @astrojs/check for type checking...');
      try {
        runPnpmCommand(
          'add -D @astrojs/check typescript@~5.9.2 @emnapi/runtime@1.11.3',
          projectDirectory,
          {
            silent: true,
          },
        );
      } catch {
        // If installation fails, we'll skip the check test
        console.warn('Failed to install @astrojs/check, check test may fail');
      }
    });

    it('should run type checking without errors', () => {
      logStep('Running check executor...');
      // This should not throw if type checking passes
      expect(() => {
        runNxCommand(`check ${testAppName}`, projectDirectory);
      }).not.toThrow();
    });
  });

  describe('build executor', () => {
    beforeAll(() => {
      // Pre-warm build to trigger syncAstrojsDependencies and stabilize package.json
      // This ensures package.json is in its final state before cache tests
      // The syncAstrojsDependencies function in build executor modifies package.json
      // on first run, which would invalidate cache for subsequent builds
      logStep('Pre-warming build to stabilize dependencies...');
      runNxCommand(`build ${testAppName}`, projectDirectory, { silent: true });
      logStep(
        'Dependencies stabilized, package.json is now stable for caching',
      );
    });

    it('should build Astro project', () => {
      logStep('Running build executor...');
      runNxCommand(`build ${testAppName}`, projectDirectory);

      logStep('Verifying build output...');
      expect(fileExists(`dist/${testAppDir}`, projectDirectory)).toBe(true);
    });

    it('should generate dist output directory', () => {
      logStep('Checking dist output...');
      expect(
        fileExists(`dist/${testAppDir}/index.html`, projectDirectory),
      ).toBe(true);
    });

    it('should have cacheable build configuration', () => {
      logStep('Verifying build target has cache enabled...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets.build).toBeDefined();
      expect(projectConfig.targets.build.cache).toBe(true);
      expect(projectConfig.targets.build.outputs).toBeDefined();
      expect(projectConfig.targets.build.outputs.length).toBeGreaterThan(0);

      logStep('Build target is properly configured for caching');
    });

    it('should cache build results', () => {
      logStep('Running build again to test caching...');

      const output = runNxCommand(`build ${testAppName}`, projectDirectory, {
        silent: true,
      });

      const hasCacheHit =
        output.includes('cache') ||
        output.includes('[existing outputs match the cache]') ||
        output.includes('[local cache]') ||
        output.includes('restored from cache') ||
        output.includes('Nx read the output from the cache') ||
        output.includes('outputs match the cache');

      if (!hasCacheHit) {
        console.error('Expected cache hit but got full rebuild');
        console.error('Build output:', output);
      }

      expect(hasCacheHit).toBe(true);
    });
  });

  describe('[266] generatePackageJson and the build cache of a new application', () => {
    // Generated after the workspace has all its Astro packages, and built
    // without a warm-up build, so the first build is the one users run
    const cacheAppName = 'cache-app';
    const cacheAppDir = `apps/${cacheAppName}`;
    const buildCommand = `build ${cacheAppName} --generatePackageJson`;
    let generatedPackageJson: string;

    beforeAll(() => {
      logStep('Generating an application for the cache test...');
      runNxCommand(
        `g @geekvetica/nx-astro:app ${cacheAppName} --directory=${cacheAppDir} --no-interactive`,
        projectDirectory,
      );
      runNxCommand('reset', projectDirectory);
      generatedPackageJson = readFile(
        `${cacheAppDir}/package.json`,
        projectDirectory,
      );
    });

    it('[266] writes the generated package.json to the workspace dist output', () => {
      logStep('Building with --generatePackageJson...');
      runNxCommand(buildCommand, projectDirectory, { silent: true });

      expect(
        fileExists(`dist/${cacheAppDir}/package.json`, projectDirectory),
      ).toBe(true);
      expect(
        fileExists(`dist/${cacheAppDir}/index.html`, projectDirectory),
      ).toBe(true);
      expect(fileExists(`${cacheAppDir}/dist`, projectDirectory)).toBe(false);
    });

    it('[266] leaves the app package.json unchanged, so the second build hits the cache', () => {
      expect(readFile(`${cacheAppDir}/package.json`, projectDirectory)).toBe(
        generatedPackageJson,
      );

      logStep('Building again without a change...');
      const output = runNxCommand(buildCommand, projectDirectory, {
        silent: true,
      });

      // Nx 22 and 23 name the cached task; Nx 24 counts it in the summary
      expect(output).toMatch(
        /\[local cache\]|\[existing outputs match the cache|Nx read the output from the cache|1 task: 1 succeeded, 1 cached/,
      );
    });
  });

  describe('test executor', () => {
    beforeAll(() => {
      // Create a simple test file
      // Note: vitest is already installed in the application generator test
      logStep('Creating test file...');
      const testContent = `
import { describe, it, expect } from 'vitest';

describe('Sample test', () => {
  it('should pass', () => {
    expect(true).toBe(true);
  });
});
`;
      writeFile(
        `${testAppDir}/src/components/Button.spec.ts`,
        testContent,
        projectDirectory,
      );
    });

    it('should run Vitest tests', () => {
      logStep('Running test executor...');
      // This should not throw if tests pass
      expect(() => {
        runNxCommand(`test ${testAppName}`, projectDirectory);
      }).not.toThrow();
    });
  });

  describe('dev server', () => {
    it('should have dev target configured', () => {
      logStep('Verifying dev server configuration...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets.dev).toBeDefined();
      expect(projectConfig.targets.dev.executor).toBe(
        '@geekvetica/nx-astro:dev',
      );

      logStep('Dev server configuration verified');
    });
  });

  describe('preview server', () => {
    it('should have preview target configured', () => {
      logStep('Verifying preview server configuration...');
      const showOutput = runNxCommand(
        `show project ${testAppName} --json`,
        projectDirectory,
        { silent: true },
      );

      const projectConfig = JSON.parse(showOutput);
      expect(projectConfig.targets.preview).toBeDefined();
      expect(projectConfig.targets.preview.executor).toBe(
        '@geekvetica/nx-astro:preview',
      );

      logStep('Preview server configuration verified');
    });
  });

  describe('import generator', () => {
    const importedAppName = 'imported-app';
    const importedAppDir = `apps/${importedAppName}`;
    const fixtureSourcePath = join(
      process.cwd(),
      'nx-astro-e2e/fixtures/sample-astro-import',
    );

    it('should import an existing Astro project', () => {
      logStep('Importing existing Astro project from fixture...');
      runNxCommand(
        `g @geekvetica/nx-astro:import --source="${fixtureSourcePath}" --name=${importedAppName} --directory=${importedAppDir} --no-interactive`,
        projectDirectory,
      );

      logStep('Verifying imported project was created...');
      expect(
        fileExists(`${importedAppDir}/astro.config.mjs`, projectDirectory),
      ).toBe(true);

      // Reset Nx to force project graph rebuild
      logStep('Resetting Nx to detect imported project...');
      runNxCommand('reset', projectDirectory);

      // Trigger project graph rebuild by listing projects
      runNxCommand('show projects', projectDirectory, { silent: true });
    }, 120000);

    it('should have copied all fixture files', () => {
      logStep('Checking that all files were copied...');
      const requiredFiles = [
        `${importedAppDir}/astro.config.mjs`,
        `${importedAppDir}/package.json`,
        `${importedAppDir}/tsconfig.json`,
        `${importedAppDir}/src/pages/index.astro`,
        `${importedAppDir}/src/env.d.ts`,
        `${importedAppDir}/public/favicon.svg`,
        `${importedAppDir}/README.md`,
      ];

      requiredFiles.forEach((file) => {
        expect(fileExists(file, projectDirectory)).toBe(true);
      });
    });

    it('should have valid project.json', () => {
      logStep('Verifying project.json...');
      expect(
        fileExists(`${importedAppDir}/project.json`, projectDirectory),
      ).toBe(true);

      const projectJson = readJsonFile<{
        name: string;
        tags?: string[];
        sourceRoot?: string;
      }>(`${importedAppDir}/project.json`, projectDirectory);

      expect(projectJson.name).toBe(importedAppName);
      expect(projectJson.sourceRoot).toBe(`${importedAppDir}/src`);
    });

    it('should be buildable', () => {
      logStep('Building imported project...');
      runNxCommand(`build ${importedAppName}`, projectDirectory);

      logStep('Verifying build output...');
      // Imported projects are automatically configured to build to the Nx workspace dist directory
      // The modifyAstroConfig utility injects outDir configuration during import
      expect(
        fileExists(`dist/${importedAppDir}/index.html`, projectDirectory),
      ).toBe(true);
    }, 120000);

    it('should handle custom directory and tags', () => {
      const customAppName = 'custom-imported';
      const customDir = 'apps/websites/custom-site';
      const customTags = 'astro,web,imported';

      logStep('Importing with custom directory and tags...');
      runNxCommand(
        `g @geekvetica/nx-astro:import --source="${fixtureSourcePath}" --name=${customAppName} --directory=${customDir} --tags=${customTags} --no-interactive`,
        projectDirectory,
      );

      logStep('Verifying custom location...');
      expect(
        fileExists(`${customDir}/astro.config.mjs`, projectDirectory),
      ).toBe(true);

      logStep('Verifying tags were applied...');
      const projectJson = readJsonFile<{
        tags?: string[];
      }>(`${customDir}/project.json`, projectDirectory);

      expect(projectJson.tags).toBeDefined();
      expect(projectJson.tags).toEqual(['astro', 'web', 'imported']);

      // Reset Nx cache
      runNxCommand('reset', projectDirectory);
    }, 120000);

    it('should reject invalid source paths', () => {
      logStep('Testing with non-existent source path...');
      const invalidPath = '/path/that/does/not/exist';

      expect(() => {
        runNxCommand(
          `g @geekvetica/nx-astro:import --source="${invalidPath}" --name=invalid-import --no-interactive`,
          projectDirectory,
        );
      }).toThrow();
    }, 60000);

    it('should reject duplicate project names', () => {
      logStep('Testing duplicate project name...');

      // Try to import again with same name as first imported project
      expect(() => {
        runNxCommand(
          `g @geekvetica/nx-astro:import --source="${fixtureSourcePath}" --name=${importedAppName} --directory=${importedAppDir} --no-interactive`,
          projectDirectory,
        );
      }).toThrow();
    }, 120000);
  });

  describe('[309] --importExisting for an app without a tsconfig.json', () => {
    // Built for the first time after the import, so neither the Nx cache nor
    // an earlier dist output can hide a broken build
    const neighbourAppName = 'neighbour-app';
    const neighbourAppDir = `apps/${neighbourAppName}`;
    const existingAppName = 'existing-app';
    const existingAppDir = `apps/${existingAppName}`;

    beforeAll(() => {
      logStep('Generating the app that must keep building...');
      runNxCommand(
        `g @geekvetica/nx-astro:app ${neighbourAppName} --directory=${neighbourAppDir} --no-interactive`,
        projectDirectory,
      );

      logStep('Creating an Astro app without a tsconfig.json...');
      mkdirSync(join(projectDirectory, existingAppDir, 'src/pages'), {
        recursive: true,
      });
      writeFile(
        `${existingAppDir}/package.json`,
        JSON.stringify(
          { name: existingAppName, version: '0.0.0', type: 'module' },
          null,
          2,
        ),
        projectDirectory,
      );
      writeFile(
        `${existingAppDir}/astro.config.mjs`,
        `import { defineConfig } from 'astro/config';

export default defineConfig({});
`,
        projectDirectory,
      );
      writeFile(
        `${existingAppDir}/src/pages/index.astro`,
        `<html lang="en">
  <head><title>Existing app</title></head>
  <body><h1>Existing app</h1></body>
</html>
`,
        projectDirectory,
      );

      logStep('Registering it with --importExisting...');
      runNxCommand(
        `g @geekvetica/nx-astro:app ${existingAppName} --directory=${existingAppDir} --importExisting --no-interactive`,
        projectDirectory,
      );
      runNxCommand('reset', projectDirectory);
    });

    it('[309] registers the app without creating a tsconfig.json or a root reference to it', () => {
      const { name } = readJsonFile<{ name: string }>(
        `${existingAppDir}/project.json`,
        projectDirectory,
      );
      expect(name).toBe(existingAppName);
      expect(
        fileExists(`${existingAppDir}/tsconfig.json`, projectDirectory),
      ).toBe(false);

      const { references } = readJsonFile<{ references: { path: string }[] }>(
        'tsconfig.json',
        projectDirectory,
      );
      const paths = references.map((reference) => reference.path);
      expect(paths).toContain(`./${neighbourAppDir}`);
      expect(paths).not.toContain(`./${existingAppDir}`);
    });

    it('[309] leaves every root tsconfig reference readable for TypeScript', () => {
      // The build below no longer proves this alone: rolldown 1.4.0 fails on a
      // reference it cannot read, 1.5.1 ignores it, and tsc fails on it.
      logStep('Type checking the root project references with tsc...');
      expect(() => {
        runPnpmCommand('exec tsc -b', projectDirectory);
      }).not.toThrow();
    });

    it('[309] still builds the other app', () => {
      logStep('Building the other app after the import...');
      runNxCommand(`build ${neighbourAppName}`, projectDirectory);

      expect(
        fileExists(`dist/${neighbourAppDir}/index.html`, projectDirectory),
      ).toBe(true);
    });
  });

  describe('imports inside .astro files', () => {
    const libName = 'shared-ui';
    const libDir = `libs/${libName}`;
    const libAlias = '@e2e/shared-ui';
    const aliasAppName = 'alias-app';
    const aliasAppDir = `apps/${aliasAppName}`;
    const greeting = 'hello from the shared ui library';

    beforeAll(() => {
      logStep('Creating a library that only an .astro file will import...');
      mkdirSync(join(projectDirectory, libDir, 'src'), { recursive: true });
      writeFile(
        `${libDir}/project.json`,
        JSON.stringify(
          {
            name: libName,
            root: libDir,
            sourceRoot: `${libDir}/src`,
            projectType: 'library',
            targets: {},
          },
          null,
          2,
        ),
        projectDirectory,
      );
      writeFile(
        `${libDir}/src/index.ts`,
        `export const greeting = '${greeting}';\n`,
        projectDirectory,
      );

      logStep('Defining the workspace alias before generating the app...');
      const rootTsconfig = readJsonFile<{
        compilerOptions?: { paths?: Record<string, string[]> };
      }>('tsconfig.base.json', projectDirectory);
      rootTsconfig.compilerOptions = {
        ...rootTsconfig.compilerOptions,
        paths: { [libAlias]: [`${libDir}/src/index.ts`] },
      };
      writeFile(
        'tsconfig.base.json',
        JSON.stringify(rootTsconfig, null, 2),
        projectDirectory,
      );

      logStep('Generating an app that imports the library from .astro only...');
      runNxCommand(
        `g @geekvetica/nx-astro:app ${aliasAppName} --directory=${aliasAppDir} --no-interactive`,
        projectDirectory,
      );
      writeFile(
        `${aliasAppDir}/src/pages/index.astro`,
        `---
import { greeting } from '${libAlias}';
---
<html lang="en">
  <head><title>Alias app</title></head>
  <body><p id="greeting">{greeting}</p></body>
</html>
`,
        projectDirectory,
      );

      runNxCommand('reset', projectDirectory);
    }, 120000);

    it('should copy the workspace alias into the generated app tsconfig', () => {
      const tsConfig = readJsonFile<{
        compilerOptions: { paths: Record<string, string[]> };
      }>(`${aliasAppDir}/tsconfig.json`, projectDirectory);

      expect(tsConfig.compilerOptions.paths).toEqual({
        [libAlias]: [`../../${libDir}/src/index.ts`],
        '@/*': ['./src/*'],
      });
    });

    it('should make the library a dependency of the app in the project graph', () => {
      logStep('Checking the project graph for the .astro import...');
      const graphFile = join(dirname(projectDirectory), 'graph.json');
      runNxCommand(`graph --file="${graphFile}"`, projectDirectory, {
        silent: true,
      });

      const { graph } = JSON.parse(readFileSync(graphFile, 'utf-8')) as {
        graph: { dependencies: Record<string, { target: string }[]> };
      };
      expect(
        graph.dependencies[aliasAppName].map((dependency) => dependency.target),
      ).toContain(libName);
    }, 120000);

    it('should report the app as affected when the library changes', () => {
      logStep('Checking affected projects...');
      const output = runNxCommand(
        `show projects --affected --files=${libDir}/src/index.ts`,
        projectDirectory,
        { silent: true },
      );

      expect(output.split('\n').map((line) => line.trim())).toContain(
        aliasAppName,
      );
    }, 120000);

    it('should build the app through the workspace alias', () => {
      logStep('Building the app that imports the library from .astro...');
      runNxCommand(`build ${aliasAppName}`, projectDirectory);

      const html = readFile(`dist/${aliasAppDir}/index.html`, projectDirectory);
      expect(html).toContain(greeting);
    }, 240000);
  });
});

/**
 * Creates a test project with create-nx-workspace and installs the plugin
 * @returns The directory where the test project was created
 */
function createTestProject() {
  const projectName = 'test-project';
  // A fresh, private (0700) directory with a random name: a fixed path in the
  // shared temp dir could be pre-created or swapped by another user
  const tempDirectory = mkdtempSync(join(tmpdir(), 'nx-astro-e2e-'));
  const projectDirectory = join(tempDirectory, projectName);

  try {
    setUpTestProject(projectName, projectDirectory);
  } catch (error) {
    // afterAll never sees this directory when setup fails, so remove it here
    rmSync(tempDirectory, { recursive: true, force: true });
    throw error;
  }

  return projectDirectory;
}

/**
 * Creates the workspace in projectDirectory. It deliberately has no
 * tsconfig.base.json, like a real `--preset apps` workspace: the generators
 * must create it.
 */
function setUpTestProject(projectName: string, projectDirectory: string) {
  // nxMajor defaults to the newest Nx major in the plugin's @nx/devkit range (nx-astro/package.json):
  // @latest moves to majors the plugin does not support yet. Raise it with that range.
  // CI sets NX_E2E_MAJOR to cover the older majors too.
  if (!/^\d+$/.test(nxMajor)) {
    throw new Error(`NX_E2E_MAJOR must be a major version (got "${nxMajor}")`);
  }
  execSync(
    `npx create-nx-workspace@${nxMajor} ${projectName} --preset apps --nxCloud=skip --no-interactive --skipGit --pm pnpm`,
    {
      cwd: dirname(projectDirectory),
      stdio: 'inherit',
      env: {
        ...process.env,
        npm_config_dangerously_allow_all_builds: 'true',
      },
    },
  );
  console.log(`Created test project in "${projectDirectory}"`);
}

/**
 * Runs `tsc -b`, which is expected to fail
 * @returns What tsc printed, or an empty string when it passed
 */
function tscBuildErrors(projectDirectory: string): string {
  try {
    runPnpmCommand('exec tsc -b', projectDirectory, { silent: true });
    return '';
  } catch (error) {
    return String((error as { stdout?: unknown }).stdout);
  }
}

interface PnpmLsNode {
  version?: string;
  dependencies?: Record<string, PnpmLsNode>;
  devDependencies?: Record<string, PnpmLsNode>;
  optionalDependencies?: Record<string, PnpmLsNode>;
}

/**
 * Collects every resolved version of a package from `pnpm ls --json` output
 * @returns The distinct versions of the package found anywhere in the tree
 */
function collectPackageVersions(
  nodes: PnpmLsNode[],
  packageName: string,
): Set<string> {
  const versions = new Set<string>();
  const visit = (node: PnpmLsNode) => {
    for (const children of [
      node.dependencies,
      node.devDependencies,
      node.optionalDependencies,
    ]) {
      for (const [name, child] of Object.entries(children ?? {})) {
        if (name === packageName && child.version) {
          versions.add(child.version);
        }
        visit(child);
      }
    }
  };
  nodes.forEach(visit);
  return versions;
}
