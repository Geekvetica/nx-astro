import {
  CreateDependencies,
  CreateDependenciesContext,
  DependencyType,
  RawProjectGraphDependency,
  validateDependency,
} from '@nx/devkit';
import { readFileSync } from 'fs';
import { join } from 'path';
import { AstroPluginOptions } from './types/plugin-options';
import { extractAstroImports } from './utils/astro-imports';
import { createSpecifierResolver } from './utils/specifier-resolver';

const ASTRO_FILE = /\.astro$/;

/**
 * CreateDependencies implementation for the Nx-Astro plugin.
 *
 * Nx does not detect imports inside `.astro` files, so a library that is only
 * imported from an Astro page would be missing from the project graph (and
 * from `affected` and `^build` cache invalidation). This analyses the `.astro`
 * files in `context.filesToProcess` and reports the dependencies they create.
 *
 * Only the files to process are read, so Nx can cache the result per file.
 */
export const createDependencies: CreateDependencies<AstroPluginOptions> = (
  _options,
  context,
) => {
  const dependencies: RawProjectGraphDependency[] = [];
  const projectFileMap = context.filesToProcess?.projectFileMap ?? {};

  const astroFilesByProject = Object.entries(projectFileMap)
    .map(([project, files]) => ({
      project,
      files: files.filter(({ file }) => ASTRO_FILE.test(file)),
    }))
    .filter(({ files }) => files.length > 0);
  if (astroFilesByProject.length === 0) {
    return dependencies;
  }

  const resolveSpecifier = createSpecifierResolver(context);

  for (const { project, files } of astroFilesByProject) {
    for (const { file } of files) {
      const source = readSource(context.workspaceRoot, file);
      if (source === undefined) continue;

      const seen = new Set<string>();
      for (const { specifier, type } of extractAstroImports(source)) {
        const target = resolveSpecifier(specifier, file, project);
        const key = `${type}:${target}`;
        if (!target || target === project || seen.has(key)) continue;

        const dependency: RawProjectGraphDependency = {
          source: project,
          target,
          sourceFile: file,
          type:
            type === 'dynamic' ? DependencyType.dynamic : DependencyType.static,
        };
        if (isValid(dependency, context)) {
          seen.add(key);
          dependencies.push(dependency);
        }
      }
    }
  }

  return dependencies;
};

function readSource(workspaceRoot: string, file: string): string | undefined {
  try {
    return readFileSync(join(workspaceRoot, file), 'utf-8');
  } catch {
    return undefined;
  }
}

function isValid(
  dependency: RawProjectGraphDependency,
  context: CreateDependenciesContext,
): boolean {
  try {
    validateDependency(dependency, context);
    return true;
  } catch {
    return false;
  }
}
