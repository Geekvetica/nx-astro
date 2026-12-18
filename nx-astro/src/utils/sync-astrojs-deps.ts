import { existsSync, readFileSync, writeFileSync } from 'fs';
import { Tree, logger, readJson, writeJson } from '@nx/devkit';
import { join } from 'path';

/**
 * Type alias for dependency record objects.
 */
type DependencyRecord = Record<string, string>;

/**
 * Synchronizes astro and @astrojs/* dependencies from workspace root to project package.json.
 *
 * This function ensures that a project's astro and @astrojs/* dependencies always match those
 * defined in the workspace root package.json before every build. This solves the
 * synchronization problem in monorepos where workspace-level Astro-related dependencies
 * need to be available in project-level package.json for Astro's build process.
 *
 * ## What it does
 * - Checks if project package.json exists, warns and exits early if not
 * - Reads workspace root package.json
 * - Extracts astro and all @astrojs/* dependencies (from both dependencies and devDependencies)
 * - Compares with project's current Astro-related dependencies
 * - Updates project package.json only if changes are detected
 * - Preserves all non-Astro dependencies in project
 * - Logs sync results (count or "already in sync")
 *
 * ## Performance Optimization
 * - Skips filesystem write when dependencies are already synchronized
 * - Uses simple JSON comparison to detect changes
 *
 * @param projectRoot - Relative path to project from workspace root (e.g., 'apps/my-app')
 * @param workspaceRoot - Absolute path to workspace root (e.g., '/Users/dev/my-workspace')
 *
 * @example Basic usage in build executor
 * ```typescript
 * // Before building project, sync @astrojs/* dependencies
 * syncAstrojsDependencies('apps/my-astro-app', context.root);
 * // Now build process has access to latest @astrojs/* deps
 * ```
 *
 * @example Handling missing project package.json
 * ```typescript
 * // If project has no package.json (e.g., imported before this feature)
 * syncAstrojsDependencies('apps/legacy-app', '/workspace');
 * // Logs warning: "package.json not found at apps/legacy-app/package.json. Skipping sync."
 * ```
 *
 * @example Sync with multiple Astro-related dependencies
 * ```typescript
 * // Root package.json:
 * // {
 * //   "dependencies": {
 * //     "astro": "^5.0.0",
 * //     "@astrojs/react": "^3.0.0"
 * //   },
 * //   "devDependencies": { "@astrojs/check": "^0.5.0" }
 * // }
 *
 * // Project package.json before:
 * // {
 * //   "dependencies": {
 * //     "astro": "^4.0.0",
 * //     "@astrojs/react": "^2.0.0",
 * //     "react": "^18.0.0"
 * //   }
 * // }
 *
 * syncAstrojsDependencies('apps/my-app', '/workspace');
 *
 * // Project package.json after:
 * // {
 * //   "dependencies": {
 * //     "astro": "^5.0.0",
 * //     "@astrojs/react": "^3.0.0",
 * //     "@astrojs/check": "^0.5.0",
 * //     "react": "^18.0.0"
 * //   }
 * // }
 * ```
 */
export function syncAstrojsDependencies(
  projectRoot: string,
  workspaceRoot: string,
): void {
  const projectPackageJsonPath = join(
    workspaceRoot,
    projectRoot,
    'package.json',
  );

  // Read project package.json directly instead of checking existence first,
  // which avoids a check-then-use race on the file
  const projectContent = readFileIfExists(projectPackageJsonPath);
  if (projectContent === undefined) {
    logger.warn(
      `package.json not found at ${projectRoot}/package.json. Skipping sync.`,
    );
    return;
  }

  // Read workspace root package.json
  const rootPackageJsonPath = join(workspaceRoot, 'package.json');
  const rootPackageJson = JSON.parse(
    readFileSync(rootPackageJsonPath, 'utf-8'),
  );

  const syncedPackageJson = withWorkspaceAstrojsDependencies(
    JSON.parse(projectContent),
    rootPackageJson,
  );
  if (syncedPackageJson === undefined) {
    logger.info(
      `Astro-related dependencies already in sync for ${projectRoot}/package.json`,
    );
    return;
  }

  // Write back to filesystem
  writeFileSync(
    projectPackageJsonPath,
    JSON.stringify(syncedPackageJson, null, 2),
  );

  // Log success
  const rootAstrojsDeps = extractAstrojsDependencies(rootPackageJson);
  const count = Object.keys(rootAstrojsDeps).length;
  const word = count === 1 ? 'dependency' : 'dependencies';
  logger.info(
    `Synced ${count} Astro-related ${word} to ${projectRoot}/package.json`,
  );
}

/**
 * Returns the project package.json with the workspace's astro and @astrojs/*
 * dependencies, or undefined when it already has exactly those.
 *
 * The comparison covers both dependency fields of the project; the synced
 * versions go to "dependencies", and other dependencies are kept.
 *
 * @param projectPackageJson - Parsed project package.json (not modified)
 * @param rootPackageJson - Parsed workspace root package.json
 * @returns The updated package.json, or undefined when nothing changes
 */
export function withWorkspaceAstrojsDependencies<
  T extends {
    dependencies?: DependencyRecord;
    devDependencies?: DependencyRecord;
  },
>(
  projectPackageJson: T,
  rootPackageJson: {
    dependencies?: DependencyRecord;
    devDependencies?: DependencyRecord;
  },
): T | undefined {
  const rootAstrojsDeps = extractAstrojsDependencies(rootPackageJson);
  const currentDeps = projectPackageJson.dependencies || {};
  const currentAstrojsDeps = extractAstrojsDependencies({
    dependencies: currentDeps,
    devDependencies: projectPackageJson.devDependencies || {},
  });

  if (areAstrojsDepsEqual(currentAstrojsDeps, rootAstrojsDeps)) {
    return undefined;
  }

  // Remove old astro/@astrojs/*, keep non-Astro deps, add the root's
  return {
    ...projectPackageJson,
    dependencies: {
      ...removeAstrojsDependencies(currentDeps),
      ...rootAstrojsDeps,
    },
  };
}

/**
 * Applies the same sync as {@link syncAstrojsDependencies} to the Nx tree,
 * so a generated project's package.json is already in sync before its first
 * build. That build then leaves the file, an input of the cached build
 * target, unchanged, and the second build hits the cache.
 *
 * Does nothing when the project or the workspace has no package.json.
 *
 * @param tree - Nx virtual file system tree
 * @param projectRoot - Project root relative to the workspace root
 */
export function syncAstrojsDependenciesInTree(
  tree: Tree,
  projectRoot: string,
): void {
  const projectPackageJsonPath = join(projectRoot, 'package.json');
  if (!tree.exists(projectPackageJsonPath) || !tree.exists('package.json')) {
    return;
  }

  const syncedPackageJson = withWorkspaceAstrojsDependencies(
    readJson(tree, projectPackageJsonPath),
    readJson(tree, 'package.json'),
  );
  if (syncedPackageJson !== undefined) {
    writeJson(tree, projectPackageJsonPath, syncedPackageJson);
  }
}

/**
 * Reads a UTF-8 file, returning undefined when it does not exist.
 *
 * Reads first and only checks existence after a failed read, so there is no
 * check-then-use race. A failed read counts as "missing" whenever existsSync
 * reports the path as absent (for example EACCES on a parent directory),
 * which keeps the earlier existsSync-first behavior; other errors, such as
 * reading a directory, are thrown.
 *
 * @param filePath - Path of the file to read
 * @returns File content, or undefined if the file does not exist
 */
function readFileIfExists(filePath: string): string | undefined {
  try {
    return readFileSync(filePath, 'utf-8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR' || !existsSync(filePath)) {
      return undefined;
    }
    throw error;
  }
}

/**
 * Removes astro and all @astrojs/* dependencies from a dependency object.
 *
 * Creates a new object containing only non-Astro dependencies.
 *
 * @param dependencies - Dependency object to filter
 * @returns New object with astro and @astrojs/* dependencies removed
 */
function removeAstrojsDependencies(
  dependencies: DependencyRecord,
): DependencyRecord {
  const filtered: DependencyRecord = {};

  for (const [name, version] of Object.entries(dependencies)) {
    // Keep only non-Astro dependencies
    if (name !== 'astro' && !name.startsWith('@astrojs/')) {
      filtered[name] = version;
    }
  }

  return filtered;
}

/**
 * Extracts astro and all @astrojs/* dependencies from a package.json object.
 *
 * Combines dependencies from both "dependencies" and "devDependencies" fields.
 *
 * @param packageJson - Parsed package.json object
 * @returns Object containing only astro and @astrojs/* dependencies with their versions
 */
function extractAstrojsDependencies(packageJson: {
  dependencies?: DependencyRecord;
  devDependencies?: DependencyRecord;
}): DependencyRecord {
  const astrojsDeps: DependencyRecord = {};

  // Extract from both dependencies and devDependencies
  const allDeps = [
    packageJson.dependencies || {},
    packageJson.devDependencies || {},
  ];

  for (const deps of allDeps) {
    for (const [name, version] of Object.entries(deps)) {
      // Include both astro itself and all @astrojs/* packages
      if (name === 'astro' || name.startsWith('@astrojs/')) {
        astrojsDeps[name] = version;
      }
    }
  }

  return astrojsDeps;
}

/**
 * Compares two Astro-related dependency objects for equality.
 *
 * @param deps1 - First dependency object
 * @param deps2 - Second dependency object
 * @returns true if both objects have the same keys and values, false otherwise
 */
function areAstrojsDepsEqual(
  deps1: DependencyRecord,
  deps2: DependencyRecord,
): boolean {
  const keys1 = Object.keys(deps1).sort();
  const keys2 = Object.keys(deps2).sort();

  // Different number of keys
  if (keys1.length !== keys2.length) {
    return false;
  }

  // Check if all keys and values match
  for (let i = 0; i < keys1.length; i++) {
    if (keys1[i] !== keys2[i]) {
      return false;
    }
    if (deps1[keys1[i]] !== deps2[keys2[i]]) {
      return false;
    }
  }

  return true;
}
