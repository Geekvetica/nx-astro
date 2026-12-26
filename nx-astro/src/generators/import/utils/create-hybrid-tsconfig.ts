import { Tree, offsetFromRoot, joinPathFragments } from '@nx/devkit';
import { getRootTsconfigToExtend } from '../../application/utils/update-root-tsconfig';
import {
  getWorkspaceAliasesForProject,
  rebasePath,
  rootTsconfigSetsBaseUrl,
  treeReader,
} from '../../application/utils/workspace-aliases';
import {
  readEffectivePaths,
  readExtendsChain,
} from '../../../utils/tsconfig-paths';

/** Astro's tsconfig presets, strictest first; each extends the next one. */
const ASTRO_PRESETS = ['strictest', 'strict', 'base'];

/**
 * Creates hybrid TypeScript configuration for imported Astro projects.
 *
 * Generates both tsconfig.base.json (extends workspace) and tsconfig.json
 * (extends local base) to integrate the project with workspace TypeScript
 * while preserving Astro-specific configuration.
 *
 * This hybrid approach provides the best of both worlds:
 * - **Workspace integration**: Inherits shared compiler options and path mappings
 * - **Astro compatibility**: Maintains Astro-specific TypeScript settings
 * - **IDE support**: Better TypeScript IntelliSense across the workspace
 * - **Nx sync compatibility**: Works seamlessly with @nx/js:typescript-sync
 *
 * The generated structure:
 * ```
 * project-root/
 * ├── tsconfig.base.json   (extends workspace and Astro's preset, adds JSX)
 * └── tsconfig.json         (extends local base, adds Astro specifics)
 * ```
 *
 * The project keeps the Astro preset it extended, or gets `base`, so that it
 * passes `tsc -b` without becoming stricter than it was. The preset comes after
 * the workspace config: its module settings have to win.
 *
 * The project's tsconfig.json declares `paths`, which replaces the inherited
 * workspace aliases. To keep them usable, the workspace aliases are copied
 * into it (rebased to the project directory) together with the aliases of the
 * imported project, which win over workspace aliases of the same name.
 *
 * @param tree - Nx virtual file system
 * @param projectRoot - Root directory of the project being imported
 *
 * @example Basic usage
 * ```typescript
 * createHybridTsconfig(tree, 'apps/my-astro-app');
 * // Creates:
 * // - apps/my-astro-app/tsconfig.base.json
 * // - apps/my-astro-app/tsconfig.json
 * ```
 *
 * @example After importing existing project
 * ```typescript
 * // In import generator after copying files:
 * copyProjectFiles(sourcePath, projectRoot, tree);
 * createHybridTsconfig(tree, projectRoot);
 * // Old tsconfig.json is replaced with hybrid configuration
 * ```
 */
export function createHybridTsconfig(tree: Tree, projectRoot: string): void {
  // Read the project's own settings first: its tsconfig files, including the
  // ones it extends, are overwritten below
  const ownAliases = readOwnAliases(tree, projectRoot);
  const astroPreset = readAstroPreset(tree, projectRoot);

  // Calculate offset for relative paths (e.g., "../../" for "apps/my-app")
  const offset = offsetFromRoot(projectRoot);

  // Create tsconfig.base.json (extends workspace base and Astro's preset)
  const baseConfigPath = joinPathFragments(projectRoot, 'tsconfig.base.json');
  const baseConfig = {
    extends: [
      `${offset}${getRootTsconfigToExtend(tree)}`,
      `astro/tsconfigs/${astroPreset}`,
    ],
    compilerOptions: {
      jsx: 'react-jsx',
      jsxImportSource: 'react',
    },
  };
  tree.write(baseConfigPath, JSON.stringify(baseConfig, null, 2) + '\n');

  // Create tsconfig.json (extends local base, adds Astro-specific settings)
  const configPath = joinPathFragments(projectRoot, 'tsconfig.json');
  const { '@/*': _workspaceAppAlias, ...workspaceAliases } =
    getWorkspaceAliasesForProject(tree, projectRoot);
  const paths: Record<string, string[]> = { ...workspaceAliases };
  for (const [alias, targets] of Object.entries(ownAliases)) {
    // An alias that points outside the project cannot be right after the
    // import, so it must not replace a workspace alias that can be
    const keepsOther =
      (alias in workspaceAliases || alias === '@/*') && escapesProject(targets);
    if (!keepsOther) {
      paths[alias] = targets;
    }
  }
  const config = {
    extends: './tsconfig.base.json',
    include: ['.astro/types.d.ts', '**/*'],
    exclude: ['dist'],
    compilerOptions: {
      ...(rootTsconfigSetsBaseUrl(tree) ? { baseUrl: '.' } : {}),
      paths: { '@/*': ['./src/*'], ...paths },
    },
  };
  tree.write(configPath, JSON.stringify(config, null, 2) + '\n');
}

/**
 * Reads the aliases the imported project already declares, including those it
 * inherits through its own `extends` chain, relative to the project directory.
 * Must run before the project's tsconfig files are overwritten.
 */
function readOwnAliases(
  tree: Tree,
  projectRoot: string,
): Record<string, string[]> {
  const { paths, pathsDir, baseUrl } = readEffectivePaths(
    treeReader(tree),
    joinPathFragments(projectRoot, 'tsconfig.json'),
  );
  if (!paths || !pathsDir) {
    return {};
  }

  const aliases: Record<string, string[]> = {};
  for (const [alias, targets] of Object.entries(paths)) {
    const valid = Array.isArray(targets)
      ? targets.filter((t): t is string => typeof t === 'string')
      : [];
    if (valid.length > 0) {
      aliases[alias] = valid.map((target) =>
        rebasePath(baseUrl ?? pathsDir, target, projectRoot),
      );
    }
  }
  return aliases;
}

/**
 * Finds the Astro preset the imported project extends, also through its own
 * local configs. The options of several presets add up, so the strictest one
 * describes them all. Must run before the project's tsconfig files are
 * overwritten.
 */
function readAstroPreset(tree: Tree, projectRoot: string): string {
  const reader = treeReader(tree);
  const chain = readExtendsChain(
    {
      ...reader,
      // A path that leaves the project now points at an unrelated config
      isFile: (file) =>
        file.startsWith(`${projectRoot}/`) && reader.isFile(file),
    },
    joinPathFragments(projectRoot, 'tsconfig.json'),
  );
  const found = chain.map(
    (parent) => /(?:^|\/)astro\/tsconfigs\/(\w+)(?:\.json)?$/.exec(parent)?.[1],
  );
  return ASTRO_PRESETS.find((preset) => found.includes(preset)) ?? 'base';
}

/** Whether every target leaves the project directory (e.g. "../shared/*"). */
function escapesProject(targets: string[]): boolean {
  return targets.every((target) => target.startsWith('..'));
}
