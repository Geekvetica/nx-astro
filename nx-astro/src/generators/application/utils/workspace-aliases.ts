import { Tree, joinPathFragments, readJson } from '@nx/devkit';
import { posix } from 'path';
import {
  EffectivePaths,
  TsconfigPaths,
  TsconfigReader,
  readEffectivePaths,
} from '../../../utils/tsconfig-paths';
import { getRootTsconfigToExtend } from './update-root-tsconfig';

type Paths = TsconfigPaths;

interface RootPaths {
  paths: Paths;
  /** Workspace-relative directory the paths are relative to. */
  baseDir: string;
}

/**
 * Returns the workspace's path aliases, rebased so that they are valid in a
 * tsconfig.json located in `projectRoot` that resolves `paths` from its own
 * directory (see `rootTsconfigSetsBaseUrl`).
 *
 * A project tsconfig that declares its own `paths` replaces the inherited
 * ones, so the workspace aliases have to be copied into it to stay usable.
 */
export function getWorkspaceAliasesForProject(
  tree: Tree,
  projectRoot: string,
): Paths {
  const rootPaths = readRootPaths(tree);
  if (!rootPaths) {
    return {};
  }

  const aliases: Paths = {};
  for (const [alias, targets] of Object.entries(rootPaths.paths)) {
    const rebased = Array.isArray(targets)
      ? targets
          .filter((target): target is string => typeof target === 'string')
          .map((target) => rebasePath(rootPaths.baseDir, target, projectRoot))
      : [];
    if (rebased.length > 0) {
      aliases[alias] = rebased;
    }
  }
  return aliases;
}

/**
 * Rebases a path that is relative to `fromDir` (both workspace-relative) so
 * that it is relative to `toDir`.
 */
export function rebasePath(
  fromDir: string,
  path: string,
  toDir: string,
): string {
  if (isUnrebasable(path)) {
    return path;
  }
  const workspacePath = posix.join(fromDir, path);
  const rebased = posix.relative(toDir || '.', workspacePath);
  // Without a baseUrl, TypeScript accepts ".astro/x" only as "./.astro/x"
  return /^\.\.?(\/|$)/.test(rebased) ? rebased : `./${rebased}`;
}

export const treeReader = (tree: Tree): TsconfigReader => ({
  read: (file) => {
    try {
      return readJson(tree, file);
    } catch {
      return undefined;
    }
  },
  isFile: (file) => tree.isFile(file),
  dirname: (file) => posix.dirname(file),
  resolve: (directory, relative) => joinPathFragments(directory, relative),
});

/** `${configDir}` templates and absolute paths do not depend on the directory. */
function isUnrebasable(path: string): boolean {
  return (
    path.startsWith('${') ||
    posix.isAbsolute(path) ||
    /^[A-Za-z]:[\\/]/.test(path)
  );
}

/**
 * Whether projects inherit a `baseUrl` from the workspace. TypeScript resolves
 * `paths` against it, so a project with its own `paths` must then set its own
 * `baseUrl`. Otherwise it should set none: TypeScript 6 deprecates the option.
 */
export function rootTsconfigSetsBaseUrl(tree: Tree): boolean {
  return readRootTsconfig(tree).baseUrl !== undefined;
}

function readRootTsconfig(tree: Tree): EffectivePaths {
  return readEffectivePaths(treeReader(tree), getRootTsconfigToExtend(tree));
}

function readRootPaths(tree: Tree): RootPaths | undefined {
  const { paths, pathsDir, baseUrl } = readRootTsconfig(tree);
  return paths && pathsDir
    ? { paths, baseDir: baseUrl ?? pathsDir }
    : undefined;
}

const APP_ALIAS: [string, string[]] = ['@/*', ['./src/*']];

/**
 * Renders the `paths` value of a generated project tsconfig: the workspace
 * aliases followed by the project's own `@/*` alias, which always wins.
 * Indented to sit under `compilerOptions` of a two-space JSON file.
 */
export function renderProjectPaths(workspaceAliases: Paths): string {
  const { '@/*': _ignored, ...inherited } = workspaceAliases;
  const entries = [...Object.entries(inherited), APP_ALIAS].map(
    ([alias, targets]) =>
      `      ${JSON.stringify(alias)}: [${targets
        .map((target) => JSON.stringify(target))
        .join(', ')}]`,
  );
  return `{\n${entries.join(',\n')}\n    }`;
}
