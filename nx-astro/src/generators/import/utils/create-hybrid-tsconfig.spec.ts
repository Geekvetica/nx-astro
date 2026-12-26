import { Tree } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { createHybridTsconfig } from './create-hybrid-tsconfig';

describe('createHybridTsconfig', () => {
  let tree: Tree;

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
  });

  describe('creating hybrid TypeScript configuration', () => {
    it('should create tsconfig.base.json in project root', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      const baseConfigPath = 'apps/my-app/tsconfig.base.json';
      expect(tree.exists(baseConfigPath)).toBe(true);
    });

    it('should create tsconfig.json in project root', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      const configPath = 'apps/my-app/tsconfig.json';
      expect(tree.exists(configPath)).toBe(true);
    });

    it('should generate tsconfig.base.json with correct structure', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      const baseConfig = JSON.parse(
        tree.read('apps/my-app/tsconfig.base.json', 'utf-8')!,
      );

      expect(baseConfig.extends).toEqual([
        '../../tsconfig.base.json',
        'astro/tsconfigs/base',
      ]);
      expect(baseConfig.compilerOptions).toBeDefined();
      expect(baseConfig.compilerOptions.jsx).toBe('react-jsx');
      expect(baseConfig.compilerOptions.jsxImportSource).toBe('react');
    });

    it('should generate tsconfig.json that extends local base', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      const config = JSON.parse(
        tree.read('apps/my-app/tsconfig.json', 'utf-8')!,
      );

      expect(config.extends).toBe('./tsconfig.base.json');
    });

    it('should generate tsconfig.json with Astro-specific settings', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      const config = JSON.parse(
        tree.read('apps/my-app/tsconfig.json', 'utf-8')!,
      );

      expect(config.include).toContain('.astro/types.d.ts');
      expect(config.include).toContain('**/*');
      expect(config.exclude).toContain('dist');
      expect(config.compilerOptions.baseUrl).toBeUndefined();
      expect(config.compilerOptions.paths).toBeDefined();
    });
  });

  describe('with different project directory structures', () => {
    it('should handle nested app directories', () => {
      createHybridTsconfig(tree, 'apps/websites/marketing');

      expect(tree.exists('apps/websites/marketing/tsconfig.base.json')).toBe(
        true,
      );
      expect(tree.exists('apps/websites/marketing/tsconfig.json')).toBe(true);

      const baseConfig = JSON.parse(
        tree.read('apps/websites/marketing/tsconfig.base.json', 'utf-8')!,
      );
      expect(baseConfig.extends[0]).toBe('../../../tsconfig.base.json');
    });

    it('should handle lib directories', () => {
      createHybridTsconfig(tree, 'libs/shared/ui');

      expect(tree.exists('libs/shared/ui/tsconfig.base.json')).toBe(true);
      expect(tree.exists('libs/shared/ui/tsconfig.json')).toBe(true);

      const baseConfig = JSON.parse(
        tree.read('libs/shared/ui/tsconfig.base.json', 'utf-8')!,
      );
      expect(baseConfig.extends[0]).toBe('../../../tsconfig.base.json');
    });

    it('should handle projects at workspace root', () => {
      createHybridTsconfig(tree, 'my-app');

      expect(tree.exists('my-app/tsconfig.base.json')).toBe(true);
      expect(tree.exists('my-app/tsconfig.json')).toBe(true);

      const baseConfig = JSON.parse(
        tree.read('my-app/tsconfig.base.json', 'utf-8')!,
      );
      expect(baseConfig.extends[0]).toBe('../tsconfig.base.json');
    });

    it('should calculate correct offsetFromRoot for single-level directory', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      const baseConfig = JSON.parse(
        tree.read('apps/my-app/tsconfig.base.json', 'utf-8')!,
      );
      // apps/my-app -> ../../
      expect(baseConfig.extends[0]).toBe('../../tsconfig.base.json');
    });

    it('should calculate correct offsetFromRoot for two-level directory', () => {
      createHybridTsconfig(tree, 'apps/group/my-app');

      const baseConfig = JSON.parse(
        tree.read('apps/group/my-app/tsconfig.base.json', 'utf-8')!,
      );
      // apps/group/my-app -> ../../../
      expect(baseConfig.extends[0]).toBe('../../../tsconfig.base.json');
    });
  });

  describe('when existing tsconfig files exist', () => {
    it('should replace existing tsconfig.json', () => {
      const projectRoot = 'apps/my-app';
      tree.write(
        `${projectRoot}/tsconfig.json`,
        JSON.stringify({ extends: 'astro/tsconfigs/strict' }),
      );

      createHybridTsconfig(tree, projectRoot);

      const config = JSON.parse(
        tree.read(`${projectRoot}/tsconfig.json`, 'utf-8')!,
      );
      // Should now extend local base, not astro/tsconfigs/strict
      expect(config.extends).toBe('./tsconfig.base.json');
    });

    it('should create tsconfig.base.json even if tsconfig.json exists', () => {
      const projectRoot = 'apps/my-app';
      tree.write(
        `${projectRoot}/tsconfig.json`,
        JSON.stringify({ extends: 'astro/tsconfigs/strict' }),
      );

      createHybridTsconfig(tree, projectRoot);

      expect(tree.exists(`${projectRoot}/tsconfig.base.json`)).toBe(true);
    });
  });

  describe('generated configuration integrity', () => {
    it('should create valid JSON files', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      // Should not throw when parsing
      expect(() => {
        JSON.parse(tree.read('apps/my-app/tsconfig.base.json', 'utf-8')!);
        JSON.parse(tree.read('apps/my-app/tsconfig.json', 'utf-8')!);
      }).not.toThrow();
    });

    it('should maintain configuration chain: project -> local base -> workspace base', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      const projectConfig = JSON.parse(
        tree.read('apps/my-app/tsconfig.json', 'utf-8')!,
      );
      const localBase = JSON.parse(
        tree.read('apps/my-app/tsconfig.base.json', 'utf-8')!,
      );

      // Project extends local base
      expect(projectConfig.extends).toBe('./tsconfig.base.json');
      // Local base extends workspace base
      expect(localBase.extends[0]).toBe('../../tsconfig.base.json');
    });
  });

  describe('Astro preset', () => {
    const PROJECT = 'apps/my-app';
    const writeConfig = (file: string, config: unknown) =>
      tree.write(`${PROJECT}/${file}`, JSON.stringify(config));
    const extendsAfterImport = () => {
      createHybridTsconfig(tree, PROJECT);
      return JSON.parse(tree.read(`${PROJECT}/tsconfig.base.json`, 'utf-8')!)
        .extends;
    };

    it.each(['base', 'strict', 'strictest'])(
      'should keep the %s preset after the workspace config',
      (preset) => {
        writeConfig('tsconfig.json', { extends: `astro/tsconfigs/${preset}` });

        expect(extendsAfterImport()).toEqual([
          '../../tsconfig.base.json',
          `astro/tsconfigs/${preset}`,
        ]);
      },
    );

    it('should use the base preset when the project has no tsconfig.json', () => {
      expect(extendsAfterImport()[1]).toBe('astro/tsconfigs/base');
    });

    it('should use the base preset when the project extends no Astro preset', () => {
      writeConfig('tsconfig.json', {
        extends: '@tsconfig/node22/tsconfig.json',
        compilerOptions: { strict: true },
      });

      expect(extendsAfterImport()[1]).toBe('astro/tsconfigs/base');
    });

    it.each([
      'astro/tsconfigs/strict.json',
      './node_modules/astro/tsconfigs/strict.json',
    ])('should recognise the preset written as %s', (parent) => {
      writeConfig('tsconfig.json', { extends: parent });

      expect(extendsAfterImport()[1]).toBe('astro/tsconfigs/strict');
    });

    it('should find a preset inherited through local configs, including the replaced tsconfig.base.json', () => {
      writeConfig('config/astro.json', { extends: 'astro/tsconfigs/strict' });
      writeConfig('tsconfig.base.json', { extends: './config/astro' });
      writeConfig('tsconfig.json', { extends: './tsconfig.base.json' });

      expect(extendsAfterImport()[1]).toBe('astro/tsconfigs/strict');
    });

    it('should keep the strictest preset when the chain has several, as their options add up', () => {
      writeConfig('tsconfig.local.json', { extends: 'astro/tsconfigs/base' });
      writeConfig('tsconfig.json', {
        extends: ['astro/tsconfigs/strict', './tsconfig.local.json'],
      });

      expect(extendsAfterImport()[1]).toBe('astro/tsconfigs/strict');
    });

    it('should not take a preset from a config outside the project', () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({ extends: 'astro/tsconfigs/strictest' }),
      );
      writeConfig('tsconfig.json', { extends: '../../tsconfig.base.json' });

      expect(extendsAfterImport()[1]).toBe('astro/tsconfigs/base');
    });

    it('should stop at configs that extend each other', () => {
      writeConfig('tsconfig.base.json', { extends: './tsconfig.json' });
      writeConfig('tsconfig.json', { extends: './tsconfig.base.json' });

      expect(extendsAfterImport()[1]).toBe('astro/tsconfigs/base');
    });
  });

  describe('baseUrl', () => {
    const optionsOf = (projectRoot: string) =>
      JSON.parse(tree.read(`${projectRoot}/tsconfig.json`, 'utf-8')!)
        .compilerOptions;

    it('should not set baseUrl when only the imported project had one', () => {
      tree.write(
        'apps/my-app/tsconfig.json',
        JSON.stringify({ compilerOptions: { baseUrl: '.' } }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(optionsOf('apps/my-app')).not.toHaveProperty('baseUrl');
    });

    it('should set its own baseUrl when the workspace config sets one', () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({ compilerOptions: { baseUrl: '.' } }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(optionsOf('apps/my-app')).toEqual({
        baseUrl: '.',
        paths: { '@/*': ['./src/*'] },
      });
    });

    it('should keep an alias of a dot directory relative, which TypeScript requires without baseUrl', () => {
      tree.write(
        'apps/my-app/tsconfig.json',
        JSON.stringify({
          compilerOptions: { paths: { '@generated/*': ['./.astro/*'] } },
        }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(optionsOf('apps/my-app').paths['@generated/*']).toEqual([
        './.astro/*',
      ]);
    });
  });

  describe('path aliases', () => {
    const pathsOf = (projectRoot: string) =>
      JSON.parse(tree.read(`${projectRoot}/tsconfig.json`, 'utf-8')!)
        .compilerOptions.paths;

    it('should only define @/* when neither the workspace nor the project has aliases', () => {
      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')).toEqual({ '@/*': ['./src/*'] });
    });

    it('should copy workspace aliases rebased to the project directory', () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: { paths: { '@my/ui': ['libs/ui/src/index.ts'] } },
        }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')).toEqual({
        '@my/ui': ['../../libs/ui/src/index.ts'],
        '@/*': ['./src/*'],
      });
    });

    it('should let the @/* alias of the project win over a workspace one', () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: { paths: { '@/*': ['libs/other/src/*'] } },
        }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')).toEqual({ '@/*': ['./src/*'] });
    });

    it('should keep the aliases of the imported project and let them win', () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: {
            paths: {
              '@my/ui': ['libs/ui/src/index.ts'],
              '~/*': ['libs/other/*'],
            },
          },
        }),
      );
      tree.write(
        'apps/my-app/tsconfig.json',
        JSON.stringify({
          compilerOptions: {
            paths: {
              '~/*': ['./app-src/*'],
              '@components/*': ['./src/components/*'],
              '@/*': ['./source/*'],
            },
          },
        }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')).toEqual({
        '@my/ui': ['../../libs/ui/src/index.ts'],
        '~/*': ['./app-src/*'],
        '@components/*': ['./src/components/*'],
        '@/*': ['./source/*'],
      });
    });

    it('should rebase the aliases of the imported project against its baseUrl', () => {
      tree.write(
        'apps/my-app/tsconfig.json',
        JSON.stringify({
          compilerOptions: { baseUrl: 'src', paths: { '@lib/*': ['lib/*'] } },
        }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')).toEqual({
        '@lib/*': ['./src/lib/*'],
        '@/*': ['./src/*'],
      });
    });

    it('should keep aliases inherited through the extends chain of the imported project', () => {
      tree.write(
        'apps/my-app/tsconfig.base.json',
        JSON.stringify({
          compilerOptions: { baseUrl: 'src', paths: { '@lib/*': ['lib/*'] } },
        }),
      );
      tree.write(
        'apps/my-app/tsconfig.json',
        JSON.stringify({ extends: './tsconfig.base.json' }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')).toEqual({
        '@lib/*': ['./src/lib/*'],
        '@/*': ['./src/*'],
      });
    });

    it('should apply a baseUrl inherited from the extends chain to own aliases', () => {
      tree.write(
        'apps/my-app/tsconfig.base.json',
        JSON.stringify({ compilerOptions: { baseUrl: 'src' } }),
      );
      tree.write(
        'apps/my-app/tsconfig.json',
        JSON.stringify({
          extends: './tsconfig.base.json',
          compilerOptions: { paths: { '@x': ['x.ts'] } },
        }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')['@x']).toEqual(['./src/x.ts']);
    });

    it('should not let an alias that escapes the project override a workspace alias', () => {
      tree.write(
        'tsconfig.base.json',
        JSON.stringify({
          compilerOptions: { paths: { '@shared/*': ['libs/shared/src/*'] } },
        }),
      );
      tree.write(
        'apps/my-app/tsconfig.json',
        JSON.stringify({
          compilerOptions: {
            paths: { '@shared/*': ['../shared/*'], '@gone/*': ['../gone/*'] },
          },
        }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')).toEqual({
        '@shared/*': ['../../libs/shared/src/*'],
        '@gone/*': ['../gone/*'],
        '@/*': ['./src/*'],
      });
    });

    it('should not let an inherited @/* that escapes the project replace the default', () => {
      tree.write(
        'apps/my-app/tsconfig.base.json',
        JSON.stringify({ compilerOptions: { paths: { '@/*': ['../src/*'] } } }),
      );
      tree.write(
        'apps/my-app/tsconfig.json',
        JSON.stringify({ extends: './tsconfig.base.json' }),
      );

      createHybridTsconfig(tree, 'apps/my-app');

      expect(pathsOf('apps/my-app')).toEqual({ '@/*': ['./src/*'] });
    });
  });
});
