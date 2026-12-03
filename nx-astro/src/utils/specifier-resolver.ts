import { CreateDependenciesContext, parseJson } from '@nx/devkit';
import { existsSync, readFileSync } from 'fs';
import { builtinModules } from 'module';
import { dirname, isAbsolute, join, posix, relative, resolve } from 'path';
import {
  TsconfigJson,
  TsconfigPaths,
  TsconfigReader,
  readEffectivePaths,
} from './tsconfig-paths';

/**
 * Resolves import specifiers found in source files to Nx project (or external
 * npm node) names.
 *
 * `TargetProjectLocator` from `@nx/js` is deliberately not used: it is an
 * internal API whose location and constructor changed between Nx 22 and 24,
 * and it needs the TypeScript compiler. The rules needed here are small:
 * relative paths, tsconfig `paths`, workspace package names and npm packages.
 */
export type SpecifierResolver = (
  specifier: string,
  sourceFile: string,
  sourceProject: string,
) => string | undefined;

interface PathMappings {
  paths: TsconfigPaths;
  /** Absolute directory the mapped paths are relative to. */
  baseDir: string;
}

const NODE_BUILTINS = new Set(builtinModules);

export function createSpecifierResolver(
  context: Pick<
    CreateDependenciesContext,
    'workspaceRoot' | 'projects' | 'externalNodes'
  >,
): SpecifierResolver {
  const { workspaceRoot, projects, externalNodes } = context;

  const rootsLongestFirst = Object.entries(projects)
    .map(([name, config]) => ({ name, root: normalizeRoot(config.root) }))
    .sort((a, b) => b.root.length - a.root.length);

  const findProjectOfPath = (workspacePath: string): string | undefined =>
    rootsLongestFirst.find(
      ({ root }) =>
        root === '.' ||
        workspacePath === root ||
        workspacePath.startsWith(`${root}/`),
    )?.name;

  const toWorkspacePath = (absolutePath: string): string | undefined => {
    const path = relative(workspaceRoot, absolutePath).split('\\').join('/');
    return path.startsWith('..') || isAbsolute(path) ? undefined : path;
  };

  const mappingsByConfig = new Map<string, PathMappings | undefined>();
  const mappingsOf = (tsconfigPath: string): PathMappings | undefined => {
    if (!mappingsByConfig.has(tsconfigPath)) {
      mappingsByConfig.set(tsconfigPath, readPathMappings(tsconfigPath));
    }
    return mappingsByConfig.get(tsconfigPath);
  };

  const rootMappings = (): PathMappings[] =>
    ['tsconfig.base.json', 'tsconfig.json']
      .map((file) => mappingsOf(join(workspaceRoot, file)))
      .filter((mappings): mappings is PathMappings => !!mappings);

  const workspacePackages = lazy(() => {
    const byName = new Map<string, string>();
    for (const { name, root } of rootsLongestFirst) {
      if (root === '.') continue;
      const packageName = readPackageName(join(workspaceRoot, root));
      if (packageName && !byName.has(packageName)) {
        byName.set(packageName, name);
      }
    }
    return byName;
  });

  const resolveWithMappings = (
    specifier: string,
    mappings: PathMappings,
  ): string | undefined => {
    for (const target of matchPaths(mappings.paths, specifier)) {
      const workspacePath = toWorkspacePath(resolve(mappings.baseDir, target));
      const project = workspacePath && findProjectOfPath(workspacePath);
      if (project) return project;
    }
    return undefined;
  };

  return (specifier, sourceFile, sourceProject) => {
    if (isIgnoredSpecifier(specifier)) return undefined;

    if (specifier.startsWith('.')) {
      const path = posix.join(posix.dirname(sourceFile), stripQuery(specifier));
      return path.startsWith('..') ? undefined : findProjectOfPath(path);
    }

    const sourceRoot = projects[sourceProject]?.root;
    const ownConfig =
      sourceRoot && normalizeRoot(sourceRoot) !== '.'
        ? mappingsOf(join(workspaceRoot, sourceRoot, 'tsconfig.json'))
        : undefined;
    for (const mappings of [ownConfig, ...rootMappings()]) {
      const project = mappings && resolveWithMappings(specifier, mappings);
      if (project) return project;
    }

    const packageName = toPackageName(specifier);
    return (
      workspacePackages().get(packageName) ??
      (externalNodes?.[`npm:${packageName}`] ? `npm:${packageName}` : undefined)
    );
  };
}

function normalizeRoot(root: string): string {
  return posix.normalize(root.split('\\').join('/')).replace(/\/$/, '') || '.';
}

function stripQuery(specifier: string): string {
  return specifier.replace(/[?#].*$/, '');
}

function isIgnoredSpecifier(specifier: string): boolean {
  return (
    specifier === '' ||
    /^[a-z][a-z0-9+.-]*:/i.test(specifier) ||
    specifier.startsWith('/') ||
    specifier.startsWith('#') ||
    NODE_BUILTINS.has(toPackageName(specifier))
  );
}

function toPackageName(specifier: string): string {
  const segments = specifier.split('/');
  return specifier.startsWith('@')
    ? segments.slice(0, 2).join('/')
    : segments[0];
}

function lazy<T>(compute: () => T): () => T {
  let value: { result: T } | undefined;
  return () => (value ??= { result: compute() }).result;
}

function readPackageName(directory: string): string | undefined {
  const manifest = readJsonc<{ name?: unknown }>(
    join(directory, 'package.json'),
  );
  return typeof manifest?.name === 'string' ? manifest.name : undefined;
}

function readJsonc<T extends object>(file: string): T | undefined {
  try {
    return parseJson<T>(readFileSync(file, 'utf-8'));
  } catch {
    return undefined;
  }
}

const diskReader: TsconfigReader = {
  read: (file) => readJsonc<TsconfigJson>(file),
  isFile: (file) => existsSync(file),
  dirname,
  resolve,
};

function readPathMappings(tsconfigPath: string): PathMappings | undefined {
  const { paths, pathsDir, baseUrl } = readEffectivePaths(
    diskReader,
    tsconfigPath,
  );
  if (!paths || !pathsDir) return undefined;
  return { paths, baseDir: baseUrl ?? pathsDir };
}

/** Returns the mapped targets of the best `paths` entry for a specifier. */
function matchPaths(
  paths: Record<string, string[]>,
  specifier: string,
): string[] {
  if (Array.isArray(paths[specifier])) {
    return paths[specifier].filter((t) => typeof t === 'string');
  }

  let best:
    { prefixLength: number; targets: string[]; match: string } | undefined;
  for (const [pattern, targets] of Object.entries(paths)) {
    const star = pattern.indexOf('*');
    if (star === -1 || !Array.isArray(targets)) continue;
    const prefix = pattern.slice(0, star);
    const suffix = pattern.slice(star + 1);
    if (
      specifier.length >= prefix.length + suffix.length &&
      specifier.startsWith(prefix) &&
      specifier.endsWith(suffix) &&
      (!best || prefix.length > best.prefixLength)
    ) {
      best = {
        prefixLength: prefix.length,
        targets,
        match: specifier.slice(prefix.length, specifier.length - suffix.length),
      };
    }
  }
  return (best?.targets ?? [])
    .filter((target) => typeof target === 'string')
    .map((target) => target.replace('*', best?.match ?? ''));
}
