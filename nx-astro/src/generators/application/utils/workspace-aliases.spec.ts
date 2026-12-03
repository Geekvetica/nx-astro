import { Tree } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { getWorkspaceAliasesForProject } from './workspace-aliases';

describe('getWorkspaceAliasesForProject', () => {
  let tree: Tree;

  const writeRoot = (config: object, file = 'tsconfig.base.json') =>
    tree.write(file, JSON.stringify(config));

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
  });

  it('should return nothing when the workspace defines no aliases', () => {
    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({});
  });

  it('should return nothing when there is no root tsconfig', () => {
    tree.delete('tsconfig.base.json');

    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({});
  });

  it('should rebase aliases to the project directory', () => {
    writeRoot({
      compilerOptions: { paths: { '@my/ui': ['libs/ui/src/index.ts'] } },
    });

    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({
      '@my/ui': ['../../libs/ui/src/index.ts'],
    });
  });

  it('should rebase relative and wildcard aliases for nested projects', () => {
    writeRoot({
      compilerOptions: {
        paths: { '@my/*': ['./libs/*/src/index.ts', 'shared/*'] },
      },
    });

    expect(getWorkspaceAliasesForProject(tree, 'apps/web/site')).toEqual({
      '@my/*': ['../../../libs/*/src/index.ts', '../../../shared/*'],
    });
  });

  it('should keep targets inside the project directory relative to it', () => {
    writeRoot({
      compilerOptions: { paths: { '@self': ['apps/my-app/src/index.ts'] } },
    });

    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({
      '@self': ['./src/index.ts'],
    });
  });

  it('should respect the baseUrl of the root tsconfig', () => {
    writeRoot({
      compilerOptions: {
        baseUrl: 'libs',
        paths: { '@my/ui': ['ui/src/index.ts'] },
      },
    });

    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({
      '@my/ui': ['../../libs/ui/src/index.ts'],
    });
  });

  it('should read aliases from the root tsconfig.json when it is the one to extend', () => {
    tree.delete('tsconfig.base.json');
    writeRoot(
      { compilerOptions: { paths: { '@my/ui': ['libs/ui/src/index.ts'] } } },
      'tsconfig.json',
    );

    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({
      '@my/ui': ['../../libs/ui/src/index.ts'],
    });
  });

  it('should accept comments in the root tsconfig', () => {
    tree.write(
      'tsconfig.base.json',
      `{ // aliases\n "compilerOptions": { "paths": { "@my/ui": ["libs/ui/src/index.ts"], }, }, }`,
    );

    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({
      '@my/ui': ['../../libs/ui/src/index.ts'],
    });
  });

  it('should ignore malformed aliases', () => {
    writeRoot({
      compilerOptions: {
        paths: { '@bad': 'libs/x', '@ok': ['libs/ok.ts', 3] },
      },
    });

    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({
      '@ok': ['../../libs/ok.ts'],
    });
  });

  it('should leave ${configDir} and absolute targets unchanged', () => {
    writeRoot({
      compilerOptions: {
        paths: {
          '@cfg/*': ['${configDir}/libs/cfg/*'],
          '@abs': ['/opt/shared/index.ts'],
        },
      },
    });

    expect(getWorkspaceAliasesForProject(tree, 'apps/my-app')).toEqual({
      '@cfg/*': ['${configDir}/libs/cfg/*'],
      '@abs': ['/opt/shared/index.ts'],
    });
  });
});
