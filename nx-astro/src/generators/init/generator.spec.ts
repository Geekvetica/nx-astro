import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { Tree, readJson, updateJson } from '@nx/devkit';
import * as devkit from '@nx/devkit';
import { initGenerator } from './generator';
import { InitGeneratorSchema } from './schema';

jest.mock('@nx/devkit', () => ({ ...jest.requireActual('@nx/devkit') }));

describe('init generator', () => {
  let tree: Tree;

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
  });

  describe('plugin registration', () => {
    it('should add plugin to nx.json plugins array', async () => {
      await initGenerator(tree, {});

      const nxJson = readJson(tree, 'nx.json');
      expect(nxJson.plugins).toBeDefined();
      expect(Array.isArray(nxJson.plugins)).toBe(true);
      expect(nxJson.plugins.length).toBeGreaterThan(0);
    });

    it('should add plugin with default options', async () => {
      await initGenerator(tree, {});

      const nxJson = readJson(tree, 'nx.json');
      const plugin = nxJson.plugins.find(
        (p: any) =>
          (typeof p === 'object' && p.plugin === '@geekvetica/nx-astro') ||
          p === '@geekvetica/nx-astro',
      );

      expect(plugin).toBeDefined();
      if (typeof plugin === 'object') {
        expect(plugin.options).toBeDefined();
        expect(plugin.options.devTargetName).toBe('dev');
        expect(plugin.options.buildTargetName).toBe('build');
        expect(plugin.options.previewTargetName).toBe('preview');
        expect(plugin.options.checkTargetName).toBe('check');
        expect(plugin.options.testTargetName).toBe('test');
        expect(plugin.options.syncTargetName).toBe('sync');
      }
    });

    it('should not duplicate plugin if already registered', async () => {
      // Register plugin first time
      await initGenerator(tree, {});

      // Try to register again
      await initGenerator(tree, {});

      const nxJson = readJson(tree, 'nx.json');
      const pluginCount = nxJson.plugins.filter(
        (p: any) =>
          (typeof p === 'object' && p.plugin === '@geekvetica/nx-astro') ||
          p === '@geekvetica/nx-astro',
      ).length;

      expect(pluginCount).toBe(1);
    });

    it('should work with empty plugins array', async () => {
      // Ensure plugins array is empty
      updateJson(tree, 'nx.json', (json) => {
        json.plugins = [];
        return json;
      });

      await initGenerator(tree, {});

      const nxJson = readJson(tree, 'nx.json');
      expect(nxJson.plugins.length).toBe(1);
    });

    it('should work with undefined plugins property', async () => {
      // Remove plugins property
      updateJson(tree, 'nx.json', (json) => {
        delete json.plugins;
        return json;
      });

      await initGenerator(tree, {});

      const nxJson = readJson(tree, 'nx.json');
      expect(nxJson.plugins).toBeDefined();
      expect(nxJson.plugins.length).toBe(1);
    });

    it('should preserve existing plugins', async () => {
      // Add some existing plugins
      updateJson(tree, 'nx.json', (json) => {
        json.plugins = ['@nx/jest', '@nx/webpack'];
        return json;
      });

      await initGenerator(tree, {});

      const nxJson = readJson(tree, 'nx.json');
      expect(nxJson.plugins.length).toBe(3);
      expect(nxJson.plugins).toContain('@nx/jest');
      expect(nxJson.plugins).toContain('@nx/webpack');
    });
  });

  describe('dependency management', () => {
    it('should add Astro dependencies to package.json as devDependencies', async () => {
      await initGenerator(tree, {});

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies).toBeDefined();
      expect(packageJson.devDependencies['astro']).toBeDefined();
      expect(packageJson.devDependencies['@astrojs/node']).toBeDefined();
    });

    it('should add dependencies with correct versions', async () => {
      await initGenerator(tree, {});

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toMatch(
        /^\^?\d+\.\d+\.\d+$/,
      );
      expect(packageJson.devDependencies['@astrojs/node']).toMatch(
        /^\^?\d+\.\d+\.\d+$/,
      );
    });

    it('should install Astro 6.x when astroVersion is "6"', async () => {
      await initGenerator(tree, { astroVersion: '6' });

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toMatch(/^\^6\./);
      expect(packageJson.devDependencies['@astrojs/node']).toMatch(/^\^10\./);
    });

    it('should install Astro 5.x when astroVersion is "5"', async () => {
      await initGenerator(tree, { astroVersion: '5' });

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toMatch(/^\^5\./);
      expect(packageJson.devDependencies['@astrojs/node']).toMatch(/^\^9\./);
    });

    it('should install Astro 7.x when astroVersion is "7"', async () => {
      await initGenerator(tree, { astroVersion: '7' });

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toMatch(/^\^7\./);
      expect(packageJson.devDependencies['@astrojs/node']).toMatch(/^\^11\./);
    });

    it('should install Astro 7.x when astroVersion is "latest"', async () => {
      await initGenerator(tree, { astroVersion: 'latest' });

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toMatch(/^\^7\./);
      expect(packageJson.devDependencies['@astrojs/node']).toMatch(/^\^11\./);
    });

    it('should install Astro 7.x by default when no astroVersion provided', async () => {
      await initGenerator(tree, {});

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toMatch(/^\^7\./);
      expect(packageJson.devDependencies['@astrojs/node']).toMatch(/^\^11\./);
    });

    it('should use existing Astro version range when astro is already installed', async () => {
      updateJson(tree, 'package.json', (json) => {
        json.devDependencies = json.devDependencies || {};
        json.devDependencies['astro'] = '^5.10.0';
        return json;
      });

      await initGenerator(tree, { astroVersion: '6' });

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toBe('^5.10.0');
    });

    it('should respect skipPackageJson option', async () => {
      const options: InitGeneratorSchema = { skipPackageJson: true };

      await initGenerator(tree, options);

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies?.['astro']).toBeUndefined();
      expect(packageJson.devDependencies?.['@astrojs/node']).toBeUndefined();
    });

    it('should not overwrite existing Astro dependencies in dependencies', async () => {
      // Add existing Astro dependency in dependencies
      updateJson(tree, 'package.json', (json) => {
        json.dependencies = json.dependencies || {};
        json.dependencies['astro'] = '^4.0.0';
        return json;
      });

      await initGenerator(tree, {});

      const packageJson = readJson(tree, 'package.json');
      // Should keep existing version in dependencies and not add to devDependencies
      expect(packageJson.dependencies['astro']).toBe('^4.0.0');
      expect(packageJson.devDependencies?.['astro']).toBeUndefined();
    });

    it('should not overwrite existing Astro dependencies in devDependencies', async () => {
      // Add existing Astro dependency in devDependencies
      updateJson(tree, 'package.json', (json) => {
        json.devDependencies = json.devDependencies || {};
        json.devDependencies['astro'] = '^4.0.0';
        return json;
      });

      await initGenerator(tree, {});

      const packageJson = readJson(tree, 'package.json');
      // Should keep existing version
      expect(packageJson.devDependencies['astro']).toBe('^4.0.0');
    });

    it('should add @astrojs/node when astro exists but @astrojs/node is missing', async () => {
      updateJson(tree, 'package.json', (json) => {
        json.devDependencies = json.devDependencies || {};
        json.devDependencies['astro'] = '^5.10.0';
        return json;
      });

      await initGenerator(tree, {});

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toBe('^5.10.0');
      expect(packageJson.devDependencies['@astrojs/node']).toBe(
        '>=9.4.3 <9.4.6',
      );
    });

    it('should add @astrojs/node with Astro 6 version when astro 6 exists', async () => {
      updateJson(tree, 'package.json', (json) => {
        json.devDependencies = json.devDependencies || {};
        json.devDependencies['astro'] = '^6.0.0';
        return json;
      });

      await initGenerator(tree, {});

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toBe('^6.0.0');
      expect(packageJson.devDependencies['@astrojs/node']).toBe(
        '>=10.0.2 <10.1.0',
      );
    });

    it('should add @astrojs/node with Astro 7 version when astro 7 exists', async () => {
      updateJson(tree, 'package.json', (json) => {
        json.devDependencies = json.devDependencies || {};
        json.devDependencies['astro'] = '^7.0.0';
        return json;
      });

      await initGenerator(tree, { astroVersion: '6' });

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['astro']).toBe('^7.0.0');
      expect(packageJson.devDependencies['@astrojs/node']).toBe(
        '>=11.0.1 <11.1.3',
      );
    });

    it.each([
      ['7.0.0', '>=11.0.1 <11.1.3'],
      ['7.1.0', '>=11.0.1 <11.1.3'],
      ['~7.1.0', '>=11.0.1 <11.1.3'],
      ['^7.2.1', '^11.1.7'],
      ['^7.3.6', '^11.1.7'],
      ['6.2.0', '>=10.0.2 <10.1.0'],
      ['^6.3.0', '^10.1.0'],
      ['^5.17.3', '^9.5.4'],
      ['>=5.0.0 <8.0.0', '>=9.0.0 <9.1.0'],
      ['^7.3.6 || 7.1.0', '>=11.0.1 <11.1.3'],
      ['7.1.0 || ^7.3.6', '>=11.0.1 <11.1.3'],
      ['^7.2.1 || ^7.3.0', '^11.1.7'],
    ])(
      'should add an @astrojs/node range compatible with existing astro %s',
      async (astroRange, expectedNodeRange) => {
        updateJson(tree, 'package.json', (json) => {
          json.devDependencies = json.devDependencies || {};
          json.devDependencies['astro'] = astroRange;
          return json;
        });

        await initGenerator(tree, {});

        const packageJson = readJson(tree, 'package.json');
        expect(packageJson.devDependencies['astro']).toBe(astroRange);
        expect(packageJson.devDependencies['@astrojs/node']).toBe(
          expectedNodeRange,
        );
      },
    );

    it.each(['^6.0.0 || ^7.0.0', '^7.0.0 || latest'])(
      'should not add @astrojs/node for compound astro range %s it cannot satisfy',
      async (astroRange) => {
        updateJson(tree, 'package.json', (json) => {
          json.devDependencies = json.devDependencies || {};
          json.devDependencies['astro'] = astroRange;
          return json;
        });

        await initGenerator(tree, {});

        const packageJson = readJson(tree, 'package.json');
        expect(packageJson.devDependencies['@astrojs/node']).toBeUndefined();
      },
    );

    it('should not add @astrojs/node when existing astro range has no lower bound', async () => {
      updateJson(tree, 'package.json', (json) => {
        json.devDependencies = json.devDependencies || {};
        json.devDependencies['astro'] = 'latest';
        return json;
      });

      await initGenerator(tree, {});

      const packageJson = readJson(tree, 'package.json');
      expect(packageJson.devDependencies['@astrojs/node']).toBeUndefined();
    });
  });

  describe('error handling', () => {
    it('should handle missing nx.json gracefully', async () => {
      // Remove nx.json
      tree.delete('nx.json');

      await expect(initGenerator(tree, {})).rejects.toThrow();
    });

    it('should handle missing package.json when not skipping', async () => {
      // Remove package.json
      tree.delete('package.json');

      await expect(initGenerator(tree, {})).rejects.toThrow();
    });

    it('should not fail when package.json is missing but skipPackageJson is true', async () => {
      // Remove package.json
      tree.delete('package.json');

      await expect(
        initGenerator(tree, { skipPackageJson: true }),
      ).resolves.not.toThrow();
    });
  });

  describe('package installation', () => {
    it('should return the install task for the added dependencies', async () => {
      const installTask = jest.fn();
      const addDependencies = jest
        .spyOn(devkit, 'addDependenciesToPackageJson')
        .mockReturnValue(installTask);

      expect(await initGenerator(tree, {})).toBe(installTask);

      addDependencies.mockRestore();
    });

    it('should not return a callback when skipPackageJson is true', async () => {
      expect(
        await initGenerator(tree, { skipPackageJson: true }),
      ).toBeUndefined();
    });

    it('should not return a callback when no dependency was added', async () => {
      updateJson(tree, 'package.json', (json) => {
        json.devDependencies = { astro: '^7.3.6', '@astrojs/node': '^11.1.7' };
        return json;
      });

      expect(await initGenerator(tree, {})).toBeUndefined();
    });
  });
});
