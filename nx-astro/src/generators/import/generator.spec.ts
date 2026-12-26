import { Tree, readProjectConfiguration, readJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { vol } from 'memfs';
import { importGenerator } from './generator';
import { ImportGeneratorSchema } from './schema';
import { withWorkspaceAstrojsDependencies } from '../../utils/sync-astrojs-deps';

// Mock the fs module for source filesystem operations
jest.mock('fs', () => require('memfs').fs);
jest.mock('fs/promises', () => require('memfs').fs.promises);

// Mock formatFiles, and the install task of addDependenciesToPackageJson, since we
// don't need to test Nx's formatting and package installation. The root
// package.json is still updated in the tree, which the import reads back.
jest.mock('@nx/devkit', () => {
  const actual = jest.requireActual('@nx/devkit');
  return {
    ...actual,
    formatFiles: jest.fn().mockResolvedValue(undefined),
    addDependenciesToPackageJson: jest.fn((...args: unknown[]) => {
      actual.addDependenciesToPackageJson(...args);
      return () => Promise.resolve();
    }),
  };
});

describe('importGenerator', () => {
  let tree: Tree;
  const sourcePath = '/external/my-astro-app';

  beforeEach(() => {
    // Create empty Nx workspace
    tree = createTreeWithEmptyWorkspace();

    // Reset memfs
    vol.reset();

    // Setup a valid Astro project in memfs
    vol.fromJSON({
      [`${sourcePath}/astro.config.mjs`]: 'export default {};',
      [`${sourcePath}/package.json`]: JSON.stringify({
        name: 'my-astro-app',
        dependencies: {
          astro: '^5.0.0',
          '@astrojs/react': '^3.0.0',
          '@astrojs/sitemap': '^3.0.0',
          react: '^18.0.0',
        },
        devDependencies: {
          '@astrojs/check': '^0.5.0',
          typescript: '^5.0.0',
        },
      }),
      [`${sourcePath}/src/pages/index.astro`]: '<h1>Hello</h1>',
      [`${sourcePath}/src/components/Button.astro`]: '<button>Click</button>',
      [`${sourcePath}/tsconfig.json`]: JSON.stringify({ compilerOptions: {} }),
      [`${sourcePath}/README.md`]: '# My Astro App',
    });
  });

  afterEach(() => {
    vol.reset();
  });

  describe('happy path', () => {
    it('should successfully import a valid Astro project', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
      };

      await expect(importGenerator(tree, options)).resolves.not.toThrow();
    });

    it('should copy project files to target directory', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'imported-app',
      };

      await importGenerator(tree, options);

      expect(tree.exists('apps/imported-app/astro.config.mjs')).toBe(true);
      expect(tree.exists('apps/imported-app/package.json')).toBe(true);
      expect(tree.exists('apps/imported-app/src/pages/index.astro')).toBe(true);
      expect(tree.exists('apps/imported-app/src/components/Button.astro')).toBe(
        true,
      );
      expect(tree.exists('apps/imported-app/tsconfig.json')).toBe(true);
      expect(tree.exists('apps/imported-app/README.md')).toBe(true);
    });

    it('should create minimal package.json with @astrojs/* dependencies', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'imported-app',
      };

      await importGenerator(tree, options);

      // Verify package.json exists
      expect(tree.exists('apps/imported-app/package.json')).toBe(true);

      // Read and parse the created package.json
      const packageJsonContent = tree.read(
        'apps/imported-app/package.json',
        'utf-8',
      );
      const packageJson = JSON.parse(packageJsonContent);

      // Verify structure
      expect(packageJson.name).toBe('imported-app');
      expect(packageJson.version).toBe('0.1.0');
      expect(packageJson.private).toBe(true);
      expect(packageJson.type).toBe('module');

      // Verify astro and @astrojs/* dependencies are present
      expect(packageJson.dependencies).toBeDefined();
      expect(packageJson.dependencies['astro']).toBe('^5.0.0');
      expect(packageJson.dependencies['@astrojs/react']).toBe('^3.0.0');
      expect(packageJson.dependencies['@astrojs/sitemap']).toBe('^3.0.0');
      expect(packageJson.dependencies['@astrojs/check']).toBe('^0.5.0');

      // Verify non-Astro dependencies are NOT in the minimal package.json
      expect(packageJson.dependencies['react']).toBeUndefined();
      expect(packageJson.dependencies['typescript']).toBeUndefined();

      // Verify devDependencies is not included (all deps are in dependencies)
      expect(packageJson.devDependencies).toBeUndefined();
    });

    it("[266] keeps the workspace's newer Astro versions in the project package.json so the first build leaves it unchanged", async () => {
      tree.write(
        'package.json',
        JSON.stringify({
          name: 'workspace',
          dependencies: { astro: '^7.4.0' },
        }),
      );

      await importGenerator(tree, { source: sourcePath, name: 'imported-app' });

      const packageJson = readJson(tree, 'apps/imported-app/package.json');
      const rootPackageJson = readJson(tree, 'package.json');
      expect(packageJson.dependencies.astro).toBe('^7.4.0');
      expect(rootPackageJson.dependencies.astro).toBe('^7.4.0');
      expect(
        withWorkspaceAstrojsDependencies(packageJson, rootPackageJson),
      ).toBeUndefined();
    });

    it('should create project.json with correct configuration', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'imported-app',
      };

      await importGenerator(tree, options);

      expect(tree.exists('apps/imported-app/project.json')).toBe(true);

      const projectConfig = readProjectConfiguration(tree, 'imported-app');
      expect(projectConfig).toBeDefined();
      expect(projectConfig.name).toBe('imported-app');
      expect(projectConfig.root).toBe('apps/imported-app');
      expect(projectConfig.projectType).toBe('application');
      expect(projectConfig.sourceRoot).toBe('apps/imported-app/src');
    });

    it('should register project in workspace', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'my-app',
      };

      await importGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig).toBeDefined();
      expect(projectConfig.name).toBe('my-app');
    });

    it('should update tsconfig.base.json paths when importPath is provided', async () => {
      // Create a minimal tsconfig.base.json
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: {
            paths: {},
          },
        }),
      );

      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'my-app',
        importPath: '@myorg/my-app',
      };

      await importGenerator(tree, options);

      const tsConfig = readJson(tree, 'tsconfig.base.json');
      expect(tsConfig.compilerOptions.paths['@myorg/my-app']).toEqual([
        './apps/my-app/src/index.ts',
      ]);
    });

    it('should call formatFiles when skipFormat is false', async () => {
      const formatFiles = require('@nx/devkit').formatFiles;

      const options: ImportGeneratorSchema = {
        source: sourcePath,
        skipFormat: false,
      };

      await importGenerator(tree, options);

      expect(formatFiles).toHaveBeenCalledWith(tree);
    });

    it('should not call formatFiles when skipFormat is true', async () => {
      const formatFiles = require('@nx/devkit').formatFiles;
      formatFiles.mockClear();

      const options: ImportGeneratorSchema = {
        source: sourcePath,
        skipFormat: true,
      };

      await importGenerator(tree, options);

      expect(formatFiles).not.toHaveBeenCalled();
    });
  });

  describe('validation failures', () => {
    it('should throw when source path does not exist', async () => {
      const options: ImportGeneratorSchema = {
        source: '/nonexistent/path',
      };

      await expect(importGenerator(tree, options)).rejects.toThrow(
        /does not exist/i,
      );
    });

    it('should throw when source does not have Astro config', async () => {
      const invalidSource = '/invalid-project';
      vol.fromJSON({
        [`${invalidSource}/package.json`]: JSON.stringify({
          dependencies: { astro: '^5.0.0' },
        }),
      });

      const options: ImportGeneratorSchema = {
        source: invalidSource,
      };

      await expect(importGenerator(tree, options)).rejects.toThrow(
        /no Astro configuration file found/i,
      );
    });

    it('should throw when project name already exists', async () => {
      // Create an existing project
      tree.write(
        'apps/existing-app/project.json',
        JSON.stringify({
          name: 'existing-app',
          root: 'apps/existing-app',
        }),
      );

      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'existing-app',
      };

      await expect(importGenerator(tree, options)).rejects.toThrow(
        /project.*existing-app.*already exists/i,
      );
    });

    it('should throw when project name is invalid', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: '123-invalid', // Starts with a number
      };

      await expect(importGenerator(tree, options)).rejects.toThrow(
        /invalid project name/i,
      );
    });

    it('should throw when target directory already exists', async () => {
      // Create a directory at the target location
      tree.write('apps/my-astro-app/existing-file.txt', 'content');

      const options: ImportGeneratorSchema = {
        source: sourcePath,
      };

      await expect(importGenerator(tree, options)).rejects.toThrow(
        /target directory.*already exists/i,
      );
    });
  });

  describe('options handling', () => {
    it('should use custom project name', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'custom-name',
      };

      await importGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'custom-name');
      expect(projectConfig.name).toBe('custom-name');
      expect(projectConfig.root).toBe('apps/custom-name');
    });

    it('should use custom directory', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'my-app',
        directory: 'packages/websites/my-app',
      };

      await importGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig.root).toBe('packages/websites/my-app');
      expect(tree.exists('packages/websites/my-app/astro.config.mjs')).toBe(
        true,
      );
    });

    it('should parse and apply custom tags', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'my-app',
        tags: 'astro,web,public-facing',
      };

      await importGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-app');
      expect(projectConfig.tags).toEqual(['astro', 'web', 'public-facing']);
    });

    it('should handle skipFormat flag', async () => {
      const formatFiles = require('@nx/devkit').formatFiles;
      formatFiles.mockClear();

      const options: ImportGeneratorSchema = {
        source: sourcePath,
        skipFormat: true,
      };

      await importGenerator(tree, options);

      expect(formatFiles).not.toHaveBeenCalled();
    });

    it('should handle importPath option', async () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: {
            paths: {},
          },
        }),
      );

      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'my-app',
        importPath: '@custom/import-path',
      };

      await importGenerator(tree, options);

      const tsConfig = readJson(tree, 'tsconfig.base.json');
      expect(
        tsConfig.compilerOptions.paths['@custom/import-path'],
      ).toBeDefined();
    });

    it('should work without importPath option', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'my-app',
      };

      await expect(importGenerator(tree, options)).resolves.not.toThrow();
    });
  });

  describe('file operations', () => {
    it('should modify astro.config.mjs to inject correct outDir', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'imported-app',
      };

      await importGenerator(tree, options);

      const configContent = tree.read(
        'apps/imported-app/astro.config.mjs',
        'utf-8',
      );
      expect(configContent).toContain("outDir: '../../dist/apps/imported-app'");
    });

    it('should exclude node_modules from copying', async () => {
      vol.fromJSON({
        [`${sourcePath}/node_modules/some-package/index.js`]: 'content',
      });

      const options: ImportGeneratorSchema = {
        source: sourcePath,
      };

      await importGenerator(tree, options);

      expect(
        tree.exists('apps/my-astro-app/node_modules/some-package/index.js'),
      ).toBe(false);
    });

    it('should exclude dist directory from copying', async () => {
      vol.fromJSON({
        [`${sourcePath}/dist/index.html`]: '<html></html>',
      });

      const options: ImportGeneratorSchema = {
        source: sourcePath,
      };

      await importGenerator(tree, options);

      expect(tree.exists('apps/my-astro-app/dist/index.html')).toBe(false);
    });

    it('should exclude .astro directory from copying', async () => {
      vol.fromJSON({
        [`${sourcePath}/.astro/types.d.ts`]: 'type definitions',
      });

      const options: ImportGeneratorSchema = {
        source: sourcePath,
      };

      await importGenerator(tree, options);

      expect(tree.exists('apps/my-astro-app/.astro/types.d.ts')).toBe(false);
    });

    it('should preserve directory structure when copying', async () => {
      vol.fromJSON({
        [`${sourcePath}/src/pages/blog/post-1.astro`]: 'post 1',
        [`${sourcePath}/src/pages/blog/post-2.astro`]: 'post 2',
        [`${sourcePath}/src/layouts/MainLayout.astro`]: 'layout',
      });

      const options: ImportGeneratorSchema = {
        source: sourcePath,
      };

      await importGenerator(tree, options);

      expect(tree.exists('apps/my-astro-app/src/pages/blog/post-1.astro')).toBe(
        true,
      );
      expect(tree.exists('apps/my-astro-app/src/pages/blog/post-2.astro')).toBe(
        true,
      );
      expect(
        tree.exists('apps/my-astro-app/src/layouts/MainLayout.astro'),
      ).toBe(true);
    });

    it('should copy file contents correctly', async () => {
      const expectedContent = '<h1>Test Content</h1>';
      vol.fromJSON({
        [`${sourcePath}/src/pages/test.astro`]: expectedContent,
      });

      const options: ImportGeneratorSchema = {
        source: sourcePath,
      };

      await importGenerator(tree, options);

      const actualContent = tree.read(
        'apps/my-astro-app/src/pages/test.astro',
        'utf-8',
      );
      expect(actualContent).toBe(expectedContent);
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete import workflow with all options', async () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: {
            paths: {},
          },
        }),
      );

      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'my-website',
        directory: 'apps/websites/my-website',
        tags: 'astro,production,web',
        importPath: '@myorg/website',
        skipFormat: false,
      };

      await importGenerator(tree, options);

      // Verify project configuration
      const projectConfig = readProjectConfiguration(tree, 'my-website');
      expect(projectConfig.name).toBe('my-website');
      expect(projectConfig.root).toBe('apps/websites/my-website');
      expect(projectConfig.tags).toEqual(['astro', 'production', 'web']);

      // Verify files were copied
      expect(tree.exists('apps/websites/my-website/astro.config.mjs')).toBe(
        true,
      );
      expect(tree.exists('apps/websites/my-website/package.json')).toBe(true);

      // Verify tsconfig was updated
      const tsConfig = readJson(tree, 'tsconfig.base.json');
      expect(tsConfig.compilerOptions.paths['@myorg/website']).toBeDefined();
    });

    it('should derive project name from source directory when name not provided', async () => {
      const options: ImportGeneratorSchema = {
        source: sourcePath, // basename is 'my-astro-app'
      };

      await importGenerator(tree, options);

      const projectConfig = readProjectConfiguration(tree, 'my-astro-app');
      expect(projectConfig.name).toBe('my-astro-app');
    });

    it('should handle source path with trailing slash', async () => {
      const options: ImportGeneratorSchema = {
        source: `${sourcePath}/`, // With trailing slash
      };

      await expect(importGenerator(tree, options)).resolves.not.toThrow();
    });
  });

  describe('error handling', () => {
    it('should provide helpful error message when source is not valid', async () => {
      const options: ImportGeneratorSchema = {
        source: '/not/a/directory',
      };

      await expect(importGenerator(tree, options)).rejects.toThrow(
        /does not exist/i,
      );
    });

    it('should provide helpful error message when project name conflicts', async () => {
      tree.write(
        'apps/conflict-app/project.json',
        JSON.stringify({
          name: 'conflict-app',
          root: 'apps/conflict-app',
        }),
      );

      const options: ImportGeneratorSchema = {
        source: sourcePath,
        name: 'conflict-app',
      };

      await expect(importGenerator(tree, options)).rejects.toThrow(
        /conflict-app/i,
      );
    });
  });

  it('should write a path mapping that is valid without baseUrl', async () => {
    tree.delete('tsconfig.base.json');

    await importGenerator(tree, { source: sourcePath, name: 'my-app' });

    const { compilerOptions } = readJson(tree, 'tsconfig.base.json');
    expect(compilerOptions.baseUrl).toBeUndefined();
    expect(Object.values(compilerOptions.paths)).toEqual([
      ['./apps/my-app/src/index.ts'],
    ]);
  });

  it('should extend the root tsconfig.json when it holds the workspace options', async () => {
    tree.delete('tsconfig.base.json');
    tree.write('tsconfig.json', '{ "compilerOptions": { "strict": true } }');

    await importGenerator(tree, { source: sourcePath, name: 'my-app' });

    expect(readJson(tree, 'apps/my-app/tsconfig.base.json').extends).toEqual([
      '../../tsconfig.json',
      'astro/tsconfigs/base',
    ]);
    expect(tree.exists('tsconfig.base.json')).toBe(false);
  });
});
