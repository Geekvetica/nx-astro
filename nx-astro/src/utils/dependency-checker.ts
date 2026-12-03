import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

/**
 * Checks if a package is installed in node_modules
 * @param packageName - Name of the npm package (e.g., '@astrojs/check')
 * @param rootDir - Root directory of the workspace
 * @returns true if package exists in node_modules, false otherwise
 */
export function isPackageInstalled(
  packageName: string,
  rootDir: string,
): boolean {
  const packagePath = join(rootDir, 'node_modules', packageName);
  return existsSync(packagePath);
}

/**
 * Detects the package manager used in the workspace
 * Priority: lock files > package.json packageManager field
 *
 * Lock files represent the actual state of the project and are more reliable
 * than the packageManager field, which might be incorrectly set or outdated.
 *
 * @param rootDir - Root directory of the workspace
 * @returns Package manager name: 'bun', 'pnpm', 'yarn', or 'npm'
 */
export function detectPackageManager(
  rootDir: string,
): 'bun' | 'pnpm' | 'yarn' | 'npm' {
  // First check lock files (most reliable indicator of actual package manager used)
  if (existsSync(join(rootDir, 'bun.lockb'))) {
    return 'bun';
  }
  if (existsSync(join(rootDir, 'pnpm-lock.yaml'))) {
    return 'pnpm';
  }
  if (existsSync(join(rootDir, 'yarn.lock'))) {
    return 'yarn';
  }

  // Fallback to package.json packageManager field if no lock files
  const packageJsonPath = join(rootDir, 'package.json');
  if (existsSync(packageJsonPath)) {
    try {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      if (packageJson.packageManager) {
        // Extract package manager name before '@' (e.g., "bun@1.0.0" → "bun")
        const pmName = packageJson.packageManager.split('@')[0];
        if (
          pmName === 'bun' ||
          pmName === 'pnpm' ||
          pmName === 'yarn' ||
          pmName === 'npm'
        ) {
          return pmName;
        }
      }
    } catch {
      // If package.json parsing fails, default to npm
    }
  }

  // bun.lock (text lockfile, bun 1.2+) is checked last so that no repository
  // that resolved to another package manager before changes
  if (existsSync(join(rootDir, 'bun.lock'))) {
    return 'bun';
  }

  // Ultimate fallback
  return 'npm';
}

/**
 * Generates the installation command for a package
 * @param packageName - Name of the npm package to install
 * @param packageManager - Package manager to use
 * @param dev - Whether to install as devDependency (default: true)
 * @param rootDir - Workspace root; pnpm needs -w to add to a workspace root
 * @returns Installation command string (e.g., 'bun add -d @astrojs/check')
 */
export function getInstallCommand(
  packageName: string,
  packageManager: string,
  dev = true,
  rootDir?: string,
): string {
  switch (packageManager) {
    case 'bun':
      return dev ? `bun add -d ${packageName}` : `bun add ${packageName}`;
    case 'pnpm':
      return pnpmAddCommand(packageName, dev, rootDir);
    case 'yarn':
      return dev ? `yarn add -D ${packageName}` : `yarn add ${packageName}`;
    case 'npm':
      return dev
        ? `npm install --save-dev ${packageName}`
        : `npm install ${packageName}`;
    default:
      // Default to npm if unknown package manager
      return dev
        ? `npm install --save-dev ${packageName}`
        : `npm install ${packageName}`;
  }
}

function pnpmAddCommand(
  packageName: string,
  dev: boolean,
  rootDir?: string,
): string {
  // pnpm refuses to add to a workspace root without -w
  const workspaceFlag =
    rootDir && existsSync(join(rootDir, 'pnpm-workspace.yaml')) ? ' -w' : '';
  return `pnpm add${dev ? ' -D' : ''}${workspaceFlag} ${packageName}`;
}
