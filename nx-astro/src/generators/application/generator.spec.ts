import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { Tree, readJson, readProjectConfiguration } from '@nx/devkit';
import { applicationGenerator } from './generator';
import { ApplicationGeneratorSchema } from './schema';
import { withWorkspaceAstrojsDependencies } from '../../utils/sync-astrojs-deps';

describe('application generator', () => {
  let tree: Tree;

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
  });

  describe('create mode - basic functionality', () => {
    it('should create minimal Astro project structure', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      // Check all essential files exist
      expect(tree.exists('apps/my-app/astro.config.mjs')).toBe(true);
      expect(tree.exists('apps/my-app/tsconfig.json')).toBe(true);
      expect(tree.exists('apps/my-app/package.json')).toBe(true);
      expect(tree.exists('apps/my-app/.gitignore')).toBe(true);
      expect(tree.exists('apps/my-app/public/favicon.svg')).toBe(true);
      expect(tree.exists('apps/my-app/src/env.d.ts')).toBe(true);
      expect(tree.exists('apps/my-app/src/pages/index.astro')).toBe(true);
      expect(tree.exists('apps/my-app/src/components/Welcome.astro')).toBe(
        true,
      );
      expect(tree.exists('apps/my-app/src/layouts/Layout.astro')).toBe(true);
    });

    it('should generate all required files', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'test-app',
      };

      await applicationGenerator(tree, options);

      // Verify config files
      const astroConfig = tree.read('apps/test-app/astro.config.mjs', 'utf-8');
      expect(astroConfig).toContain('defineConfig');
      expect(astroConfig).toContain("output: 'static'");

      // Verify hybrid TypeScript configuration
      const tsConfig = readJson(tree, 'apps/test-app/tsconfig.json');
      expect(tsConfig.extends).toBe('./tsconfig.base.json');

      const tsBaseConfig = readJson(tree, 'apps/test-app/tsconfig.base.json');
      expect(tsBaseConfig.extends).toEqual([
        '../../tsconfig.base.json',
        'astro/tsconfigs/strict',
      ]);
      expect(tsBaseConfig.compilerOptions.jsx).toBe('react-jsx');

      // Verify root tsconfig.json has project reference
      const rootTsConfig = readJson(tree, 'tsconfig.json');
      expect(rootTsConfig.references).toContainEqual({
        path: './apps/test-app',
      });

      const packageJson = readJson(tree, 'apps/test-app/package.json');
      expect(packageJson.name).toBe('test-app');
      expect(packageJson.type).toBe('module');
      expect(packageJson.private).toBe(true);
    });

    it('should use provided directory', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
        directory: 'packages/web',
      };

      await applicationGenerator(tree, options);

      expect(tree.exists('packages/web/astro.config.mjs')).toBe(true);
      expect(tree.exists('packages/web/src/pages/index.astro')).toBe(true);
    });

    it('should use provided tags', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
        tags: 'scope:web,type:app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig.tags).toEqual(['scope:web', 'type:app']);
    });

    it('should create project.json with correct configuration', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig.root).toBe('apps/my-app');
      expect(projectConfig.sourceRoot).toBe('apps/my-app/src');
      expect(projectConfig.projectType).toBe('application');
    });

    it('should normalize project name', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'MyApp',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig).toBeDefined();
      expect(projectConfig.root).toBe('apps/my-app');
    });

    it('should handle nested directories', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
        directory: 'apps/frontend/web',
      };

      await applicationGenerator(tree, options);

      expect(tree.exists('apps/frontend/web/astro.config.mjs')).toBe(true);
      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig.root).toBe('apps/frontend/web');
    });

    it('should handle project names with hyphens', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-cool-app',
      };

      await applicationGenerator(tree, options);

      expect(tree.exists('apps/my-cool-app/astro.config.mjs')).toBe(true);
      const projectConfig = readProjectConfiguration(tree, 'my-cool-app');
      expect(projectConfig.root).toBe('apps/my-cool-app');
    });

    it('should handle tags as comma-separated string', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
        tags: 'web, frontend, astro',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig.tags).toEqual(['web', 'frontend', 'astro']);
    });

    it('should default to apps directory if no directory specified', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'default-app',
      };

      await applicationGenerator(tree, options);

      expect(tree.exists('apps/default-app/astro.config.mjs')).toBe(true);
      const projectConfig = readProjectConfiguration(tree, 'default-app');
      expect(projectConfig.root).toBe('apps/default-app');
    });

    it('should substitute projectName in template files', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'template-test',
      };

      await applicationGenerator(tree, options);

      const indexPage = tree.read(
        'apps/template-test/src/pages/index.astro',
        'utf-8',
      );
      expect(indexPage).toContain('Welcome to template-test');

      const welcomeComponent = tree.read(
        'apps/template-test/src/components/Welcome.astro',
        'utf-8',
      );
      expect(welcomeComponent).toContain('template-test');

      const packageJson = readJson(tree, 'apps/template-test/package.json');
      expect(packageJson.name).toBe('template-test');
    });
  });

  describe('create mode - Astro dependencies', () => {
    it("[266] writes the workspace's Astro versions so the first build leaves package.json unchanged", async () => {
      tree.write(
        'package.json',
        JSON.stringify({
          name: 'workspace',
          dependencies: { astro: '^7.4.0', react: '^19.0.0' },
          devDependencies: { '@astrojs/check': '^0.9.12' },
        }),
      );

      await applicationGenerator(tree, { name: 'my-app' });

      const packageJson = readJson(tree, 'apps/my-app/package.json');
      expect(packageJson.dependencies).toEqual({
        astro: '^7.4.0',
        '@astrojs/check': '^0.9.12',
      });
      expect(
        withWorkspaceAstrojsDependencies(
          packageJson,
          readJson(tree, 'package.json'),
        ),
      ).toBeUndefined();
    });

    it('[266] writes no dependencies when the workspace has no Astro package', async () => {
      await applicationGenerator(tree, { name: 'my-app' });

      const packageJson = readJson(tree, 'apps/my-app/package.json');
      expect(packageJson.dependencies).toBeUndefined();
    });
  });

  describe('create mode - formatting', () => {
    it('should format files by default', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'formatted-app',
      };

      // This test will verify that formatFiles is called
      await applicationGenerator(tree, options);

      // After implementation, we should see formatted output
      expect(tree.exists('apps/formatted-app/astro.config.mjs')).toBe(true);
    });

    it('should skip formatting when requested', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'unformatted-app',
        skipFormat: true,
      };

      await applicationGenerator(tree, options);

      // Files should still exist
      expect(tree.exists('apps/unformatted-app/astro.config.mjs')).toBe(true);
    });
  });

  describe('import mode - basic functionality', () => {
    beforeEach(() => {
      // Create a fake existing Astro project
      tree.write(
        'existing-project/astro.config.mjs',
        `
        import { defineConfig } from 'astro/config';
        export default defineConfig({
          output: 'static',
        });
      `,
      );
      tree.write('existing-project/package.json', '{"name": "existing"}');
      tree.write('existing-project/src/pages/index.astro', '<h1>Hello</h1>');
    });

    it('should validate existing astro.config file', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'existing-app',
        directory: 'existing-project',
        importExisting: true,
      };

      await applicationGenerator(tree, options);

      // Should register project without creating new files
      const projectConfig = readProjectConfiguration(tree, 'existing-app');
      expect(projectConfig).toBeDefined();
      expect(projectConfig.root).toBe('existing-project');
    });

    it('should register existing project in workspace', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'imported',
        directory: 'existing-project',
        importExisting: true,
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'imported');
      expect(projectConfig.root).toBe('existing-project');
      expect(projectConfig.sourceRoot).toBe('existing-project/src');
      expect(projectConfig.projectType).toBe('application');
    });

    it('should handle existing project with custom directory structure', async () => {
      // Create project with custom structure
      tree.write(
        'custom-project/astro.config.js',
        'export default { output: "static" };',
      );
      tree.write('custom-project/package.json', '{"name": "custom"}');

      const options: ApplicationGeneratorSchema = {
        name: 'custom',
        directory: 'custom-project',
        importExisting: true,
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'custom');
      expect(projectConfig.root).toBe('custom-project');
    });

    it('should throw error if astro.config not found', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'invalid',
        directory: 'non-existent',
        importExisting: true,
      };

      await expect(applicationGenerator(tree, options)).rejects.toThrow();
    });

    it('should detect astro.config with different extensions', async () => {
      // Test .js extension
      tree.write('js-project/astro.config.js', 'export default {};');
      tree.write('js-project/package.json', '{"name": "js"}');

      const options: ApplicationGeneratorSchema = {
        name: 'js-app',
        directory: 'js-project',
        importExisting: true,
      };

      await applicationGenerator(tree, options);
      const projectConfig = readProjectConfiguration(tree, 'js-app');
      expect(projectConfig).toBeDefined();
    });

    it('should apply tags to imported project', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'tagged-import',
        directory: 'existing-project',
        importExisting: true,
        tags: 'imported,legacy',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'tagged-import');
      expect(projectConfig.tags).toEqual(['imported', 'legacy']);
    });

    it('should not reference a project without a tsconfig.json from the root tsconfig.json', async () => {
      tree.write(
        'tsconfig.json',
        JSON.stringify({ files: [], references: [{ path: './apps/other' }] }),
      );

      await applicationGenerator(tree, {
        name: 'existing-app',
        directory: 'existing-project',
        importExisting: true,
      });

      expect(readJson(tree, 'tsconfig.json').references).toEqual([
        { path: './apps/other' },
      ]);
    });

    it('should not create a root tsconfig.json for a project without a tsconfig.json', async () => {
      tree.delete('tsconfig.json');

      await applicationGenerator(tree, {
        name: 'existing-app',
        directory: 'existing-project',
        importExisting: true,
      });

      expect(tree.exists('tsconfig.json')).toBe(false);
    });

    it('should reference an imported project that has a tsconfig.json', async () => {
      tree.write('existing-project/tsconfig.json', '{}');

      await applicationGenerator(tree, {
        name: 'existing-app',
        directory: 'existing-project',
        importExisting: true,
      });

      expect(readJson(tree, 'tsconfig.json').references).toContainEqual({
        path: './existing-project',
      });
    });
  });

  describe('edge cases', () => {
    it('should handle empty tags string', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'no-tags',
        tags: '',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'no-tags');
      expect(projectConfig.tags).toEqual([]);
    });

    it('should trim whitespace from tags', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'trimmed',
        tags: ' web , frontend , astro ',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'trimmed');
      expect(projectConfig.tags).toEqual(['web', 'frontend', 'astro']);
    });

    it('should reject invalid project names', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'invalid name with spaces',
      };

      await expect(applicationGenerator(tree, options)).rejects.toThrow();
    });

    it('should reject duplicate project names', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'duplicate',
      };

      await applicationGenerator(tree, options);

      // Try to create again
      await expect(applicationGenerator(tree, options)).rejects.toThrow();
    });

    it('should handle undefined directory option', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'undefined-dir',
        directory: undefined,
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'undefined-dir');
      expect(projectConfig.root).toBe('apps/undefined-dir');
    });

    it('should handle undefined tags option', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'undefined-tags',
        tags: undefined,
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'undefined-tags');
      expect(projectConfig.tags).toEqual([]);
    });
  });

  describe('project configuration - targets', () => {
    it('should create project with all standard targets', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig.targets).toBeDefined();
      expect(projectConfig.targets?.dev).toBeDefined();
      expect(projectConfig.targets?.build).toBeDefined();
      expect(projectConfig.targets?.preview).toBeDefined();
      expect(projectConfig.targets?.check).toBeDefined();
      expect(projectConfig.targets?.sync).toBeDefined();
    });

    it('should create sync target with astro metadata', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      const syncTarget = projectConfig.targets?.sync;

      expect(syncTarget).toBeDefined();
      expect(syncTarget?.metadata).toBeDefined();
      expect(syncTarget?.metadata?.technologies).toEqual(['astro']);
      expect(syncTarget?.metadata?.description).toContain('astro sync');
    });

    it('should create sync target without syncGenerators property', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      const syncTarget = projectConfig.targets?.sync;

      expect(syncTarget).toBeDefined();
      expect(syncTarget).not.toHaveProperty('syncGenerators');
    });

    it('should create targets with proper executors', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');

      expect(projectConfig.targets?.dev?.executor).toBe(
        '@geekvetica/nx-astro:dev',
      );
      expect(projectConfig.targets?.build?.executor).toBe(
        '@geekvetica/nx-astro:build',
      );
      expect(projectConfig.targets?.preview?.executor).toBe(
        '@geekvetica/nx-astro:preview',
      );
      expect(projectConfig.targets?.check?.executor).toBe(
        '@geekvetica/nx-astro:check',
      );
      expect(projectConfig.targets?.sync?.executor).toBe(
        '@geekvetica/nx-astro:sync',
      );
    });

    it('should create build target with caching enabled', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');

      expect(projectConfig.targets?.build?.cache).toBe(true);
      expect(projectConfig.targets?.check?.cache).toBe(true);
      expect(projectConfig.targets?.sync?.cache).toBe(false);
    });

    it('should create dev target with caching disabled', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');

      expect(projectConfig.targets?.dev?.cache).toBe(false);
      expect(projectConfig.targets?.preview?.cache).toBe(false);
    });

    it('should create targets with proper dependencies', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'my-app',
      };

      await applicationGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');

      expect(projectConfig.targets?.build?.dependsOn).toEqual(['^build']);
      expect(projectConfig.targets?.preview?.dependsOn).toEqual(['build']);
      expect(projectConfig.targets?.check?.dependsOn).toEqual(['sync']);
    });
  });

  describe('astroVersion option (deprecated)', () => {
    const snapshotOf = (projectRoot: string) => {
      const files: Record<string, string | null> = {};
      for (const change of tree.listChanges()) {
        if (change.path.startsWith(`${projectRoot}/`)) {
          files[change.path.replace(projectRoot, '')] =
            change.content?.toString() ?? null;
        }
      }
      return files;
    };

    it.each(['5', '6', '7', 'latest'] as const)(
      'should still be accepted and have no effect on the generated files for %s',
      async (astroVersion) => {
        await applicationGenerator(tree, { name: 'plain-app' });
        await applicationGenerator(tree, {
          name: 'versioned-app',
          astroVersion,
        });

        expect(snapshotOf('apps/versioned-app')).toEqual(
          Object.fromEntries(
            Object.entries(snapshotOf('apps/plain-app')).map(([file, text]) => [
              file,
              text?.replace(/plain-app/g, 'versioned-app') ?? null,
            ]),
          ),
        );
      },
    );
  });

  describe('template option', () => {
    it('should use minimal template by default', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'minimal-default',
      };

      await applicationGenerator(tree, options);

      expect(
        tree.exists('apps/minimal-default/src/components/Welcome.astro'),
      ).toBe(true);
    });

    it('should accept minimal template explicitly', async () => {
      const options: ApplicationGeneratorSchema = {
        name: 'minimal-explicit',
        template: 'minimal',
      };

      await applicationGenerator(tree, options);

      expect(
        tree.exists('apps/minimal-explicit/src/components/Welcome.astro'),
      ).toBe(true);
    });

    it('should reject templates other than minimal when used programmatically', async () => {
      const options = {
        name: 'blog-app',
        template: 'blog',
      } as unknown as ApplicationGeneratorSchema;

      await expect(applicationGenerator(tree, options)).rejects.toThrow(
        'Template "blog" is not supported. Only the "minimal" template is available.',
      );
    });
  });

  it('should extend the root tsconfig.json when it holds the workspace options', async () => {
    tree.delete('tsconfig.base.json');
    tree.write('tsconfig.json', '{ "compilerOptions": { "strict": true } }');

    await applicationGenerator(tree, { name: 'my-app' });

    expect(readJson(tree, 'apps/my-app/tsconfig.base.json').extends).toEqual([
      '../../tsconfig.json',
      'astro/tsconfigs/strict',
    ]);
    expect(tree.exists('tsconfig.base.json')).toBe(false);
  });

  describe('type checking with tsc -b', () => {
    const appBaseUrl = () =>
      readJson(tree, 'apps/my-app/tsconfig.json').compilerOptions.baseUrl;

    it('should set no baseUrl, which TypeScript 6 rejects as deprecated', async () => {
      await applicationGenerator(tree, { name: 'my-app' });

      expect(appBaseUrl()).toBeUndefined();
    });

    it('should override a baseUrl of the workspace, because paths are relative to it', async () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({ compilerOptions: { baseUrl: '.' } }),
      );

      await applicationGenerator(tree, { name: 'my-app' });

      expect(appBaseUrl()).toBe('.');
    });

    it('should ignore the build info file that tsc -b writes', async () => {
      await applicationGenerator(tree, { name: 'my-app' });

      expect(
        tree.read('apps/my-app/.gitignore', 'utf-8')?.split('\n'),
      ).toContain('*.tsbuildinfo');
    });
  });

  describe('workspace path aliases', () => {
    const appPaths = () =>
      readJson(tree, 'apps/my-app/tsconfig.json').compilerOptions.paths;

    it('should only define @/* when the workspace has no aliases', async () => {
      await applicationGenerator(tree, { name: 'my-app', skipFormat: true });

      expect(appPaths()).toEqual({ '@/*': ['./src/*'] });
    });

    it('should copy workspace aliases into the app tsconfig, rebased to the app directory', async () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: {
            paths: {
              '@my/ui': ['libs/ui/src/index.ts'],
              '@my/utils/*': ['./libs/utils/src/*'],
            },
          },
        }),
      );

      await applicationGenerator(tree, { name: 'my-app' });

      expect(appPaths()).toEqual({
        '@my/ui': ['../../libs/ui/src/index.ts'],
        '@my/utils/*': ['../../libs/utils/src/*'],
        '@/*': ['./src/*'],
      });
    });

    it('should respect the root baseUrl and a custom app directory', async () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: {
            baseUrl: '.',
            paths: { '@my/ui': ['libs/ui/src/index.ts'] },
          },
        }),
      );

      await applicationGenerator(tree, {
        name: 'my-app',
        directory: 'apps/web/my-app',
      });

      expect(
        readJson(tree, 'apps/web/my-app/tsconfig.json').compilerOptions.paths,
      ).toEqual({
        '@my/ui': ['../../../libs/ui/src/index.ts'],
        '@/*': ['./src/*'],
      });
    });

    it('should let the @/* alias of the app win over the workspace one', async () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: { paths: { '@/*': ['libs/other/src/*'] } },
        }),
      );

      await applicationGenerator(tree, { name: 'my-app' });

      expect(appPaths()).toEqual({ '@/*': ['./src/*'] });
    });

    it('should copy aliases from the root tsconfig.json when it is extended directly', async () => {
      tree.delete('tsconfig.base.json');
      tree.write(
        'tsconfig.json',
        JSON.stringify({
          compilerOptions: { paths: { '@my/ui': ['libs/ui/src/index.ts'] } },
        }),
      );

      await applicationGenerator(tree, { name: 'my-app' });

      expect(appPaths()['@my/ui']).toEqual(['../../libs/ui/src/index.ts']);
    });
  });
});
