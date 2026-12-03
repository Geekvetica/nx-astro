import { Tree, joinPathFragments, readJson } from '@nx/devkit';
import { posix } from 'path';
import { getRootTsconfigToExtend } from './update-root-tsconfig';

type Paths = Record<string, string[]>;

interface RootPaths {
  paths: Paths;
  /** Workspace-relative directory the paths are relative to. */
  baseDir: string;
}

/**
 * Returns the workspace's path aliases, rebased so that they are valid in a
 * tsconfig.json located in `projectRoot` whose `baseUrl` is that directory.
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
  const workspacePath = posix.join(fromDir, path);
  const rebased = posix.relative(toDir || '.', workspacePath);
  return rebased.startsWith('.') ? rebased : `./${rebased}`;
}

function readRootPaths(tree: Tree): RootPaths | undefined {
  const rootConfig = getRootTsconfigToExtend(tree);
  if (!tree.exists(rootConfig)) return undefined;

  const { paths, pathsDir, baseUrl } = readPaths(tree, rootConfig, 0);
  return paths && pathsDir
    ? { paths, baseDir: baseUrl ?? pathsDir }
    : undefined;
}

interface InheritedPaths {
  paths?: Paths;
  /** Workspace-relative directory of the config that defines `paths`. */
  pathsDir?: string;
  /** Workspace-relative `baseUrl`, when one is set. */
  baseUrl?: string;
}

const MAX_EXTENDS_DEPTH = 10;

function readPaths(tree: Tree, file: string, depth: number): InheritedPaths {
  let config: {
    extends?: unknown;
    compilerOptions?: { paths?: unknown; baseUrl?: unknown };
  };
  try {
    config = readJson(tree, file);
  } catch {
    return {};
  }
  if (!config || typeof config !== 'object' || depth > MAX_EXTENDS_DEPTH) {
    return {};
  }

  const directory = posix.dirname(file);
  let result: InheritedPaths = {};
  for (const parent of [config.extends].flat()) {
    if (typeof parent !== 'string' || !parent.startsWith('.')) continue;
    const parentFile = joinPathFragments(directory, parent);
    const resolved = [parentFile, `${parentFile}.json`].find((candidate) =>
      tree.isFile(candidate),
    );
    if (resolved)
      result = { ...result, ...readPaths(tree, resolved, depth + 1) };
  }

  const options = config.compilerOptions;
  if (typeof options?.baseUrl === 'string') {
    result.baseUrl = joinPathFragments(directory, options.baseUrl);
  }
  if (options?.paths && typeof options.paths === 'object') {
    result.paths = options.paths as Paths;
    result.pathsDir = directory;
  }
  return result;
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
